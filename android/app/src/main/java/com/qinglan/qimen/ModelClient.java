package com.qinglan.qimen;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ConcurrentHashMap;

final class ModelClient {
    private final Vault vault;
    private final ConcurrentHashMap<String,ModelRequestControl> requests=new ConcurrentHashMap<>();
    ModelClient(Vault vault) { this.vault = vault; }
    synchronized JSONObject settings() throws Exception {
        JSONObject saved = new JSONObject(vault.get("modelSettings", "{}"));
        return new JSONObject().put("provider", saved.optString("provider", "configured")).put("baseUrl", saved.optString("baseUrl", ""))
            .put("model", saved.optString("model", "")).put("protocol", saved.optString("protocol", "chat")).put("hasKey", !vault.get("modelKey", "").isEmpty());
    }
    synchronized JSONObject save(JSONObject args) throws Exception {
        if (args.optString("provider").equals("deepseek")) {
            args.put("baseUrl", "https://api.deepseek.com").put("protocol", "chat");
            if(args.optString("model").trim().isEmpty())args.put("model", "deepseek-flash");
        }
        String protocol = args.optString("protocol", "chat");
        if (!java.util.Arrays.asList("chat", "responses", "anthropic").contains(protocol)) throw new IllegalArgumentException("请选择受支持的模型接口");
        String base = ModelAccountPolicy.normalizeEndpoint(args.optString("baseUrl", "")),provider=args.optString("provider", "custom");
        JSONObject previous=settings();
        boolean sameAccount=ModelAccountPolicy.canReuseKey(previous.optString("provider"),previous.optString("baseUrl"),provider,base);
        JSONObject saved = new JSONObject().put("provider", provider).put("baseUrl", base).put("model", args.optString("model", "").trim()).put("protocol", protocol);
        if (args.optBoolean("removeKey")) vault.remove("modelKey");
        else if (!args.optString("apiKey", "").trim().isEmpty()) vault.put("modelKey", args.getString("apiKey").trim());
        else if (!sameAccount) vault.remove("modelKey");
        vault.put("modelSettings", saved.toString()); return settings();
    }
    void prepare(String id,String scope){requests.put(id,new ModelRequestControl(ModelRequestControl.timeoutMs(scope)));}
    void discard(String id){ModelRequestControl call=requests.remove(id);if(call!=null)call.close();}
    boolean cancel(String id){ModelRequestControl call=requests.get(id);return call!=null&&call.cancel(false);}
    void cancelAll(){for(ModelRequestControl call:requests.values())call.cancel(false);}
    JSONObject infer(String prompt,String scope,String id,JSONObject options,java.util.function.Consumer<JSONObject> progress) throws Exception {
        ModelRequestControl call=requests.get(id);if(call==null)throw new IllegalStateException("解读请求已结束");
        try {return inferRequest(prompt,scope,call,options,progress);} catch(Exception error){call.check();throw error;}
        finally {requests.remove(id,call);call.close();}
    }
    private JSONObject inferRequest(String prompt,String scope,ModelRequestControl call,JSONObject options,java.util.function.Consumer<JSONObject> progress) throws Exception {
        call.check();
        JSONObject cfg = settings(); String model = cfg.optString("model"), base = cfg.optString("baseUrl").replaceAll("/+$", ""), key = vault.get("modelKey", "");
        if (base.isEmpty() || model.isEmpty() || key.isEmpty()) throw new IllegalStateException("请先在模型设置中填写 API 地址、模型和个人 Key");
        if (prompt.isEmpty() || prompt.length() > 1200000) throw new IllegalArgumentException("本次解读内容为空或过长");
        String protocol = cfg.getString("protocol"), endpoint = protocol.equals("anthropic") ? "/messages" : protocol.equals("responses") ? "/responses" : "/chat/completions";
        if (!base.endsWith(endpoint)) base += endpoint;
        boolean streaming=options.optBoolean("stream");
        JSONObject request = new JSONObject().put("model", model).put("stream", streaming);
        if(new URL(base).getHost().equalsIgnoreCase("api.deepseek.com")&&protocol.equals("chat")){
            String effort=options.optString("thinking","high");if(!java.util.Arrays.asList("none","low","high","max").contains(effort))effort="high";
            request.put("reasoning_effort",effort).put("thinking",new JSONObject().put("type",effort.equals("none")?"disabled":"enabled"));
        }
        if (protocol.equals("responses")) {
            request.put("input", prompt).put("store",false);
            if(model.matches("(?:.*/)?gpt-[56](?:[.\\-].*)?")&&options.has("thinking"))request.put("reasoning",new JSONObject().put("effort",options.getString("thinking")));
        }
        else request.put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", prompt)));
        if (protocol.equals("anthropic")) request.put("max_tokens", 10000);
        HttpURLConnection connection = (HttpURLConnection)new URL(base).openConnection();
        call.bind(connection);
        connection.setRequestMethod("POST"); connection.setConnectTimeout(20000); connection.setReadTimeout(ModelRequestControl.timeoutMs(scope)); connection.setDoOutput(true);
        connection.setRequestProperty("Content-Type", "application/json");
        if (protocol.equals("anthropic")) { connection.setRequestProperty("x-api-key", key); connection.setRequestProperty("anthropic-version", "2023-06-01"); }
        else connection.setRequestProperty("Authorization", "Bearer " + key);
        byte[] body = request.toString().getBytes(StandardCharsets.UTF_8); connection.setFixedLengthStreamingMode(body.length);
        try {
            connection.getOutputStream().write(body); int status = connection.getResponseCode();
            InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            boolean eventStream=connection.getContentType()!=null&&connection.getContentType().contains("text/event-stream");
            if(status<400&&streaming&&eventStream&&protocol.equals("responses"))return ResponsesStream.read(stream,model,call::check,progress);
            if(status<400&&streaming&&eventStream){
                StringBuilder text=new StringBuilder();String actual=model;boolean ended=false;
                try(java.io.BufferedReader reader=new java.io.BufferedReader(new java.io.InputStreamReader(stream,StandardCharsets.UTF_8))){
                    String line;while((line=reader.readLine())!=null){call.check();if(!line.startsWith("data:"))continue;String data=line.substring(5).trim();if(data.isEmpty())continue;if(data.equals("[DONE]")){ended=true;break;}
                        JSONObject event=new JSONObject(data);
                        JSONArray choices=event.optJSONArray("choices");
                        JSONObject choice=choices==null?null:choices.optJSONObject(0);
                        ModelCompletion.check(event,choice,event.optJSONObject("delta"));
                        actual=event.optString("model",actual);JSONObject delta=event.optJSONObject("delta");
                        if(protocol.equals("chat"))delta=choice==null?null:choice.optJSONObject("delta");
                        else {
                            if(event.optString("type").equals("message_start"))actual=event.getJSONObject("message").optString("model",actual);
                            if(event.optString("type").equals("message_stop"))ended=true;
                        }
                        if(delta!=null){String content=protocol.equals("chat")?streamString(delta,"content"):delta.optString("type").equals("text_delta")?streamString(delta,"text"):"";
                            String thinking=protocol.equals("chat")?streamString(delta,"reasoning_content"):delta.optString("type").equals("thinking_delta")?streamString(delta,"thinking"):"";
                            if(!content.isEmpty()){text.append(content);progress.accept(new JSONObject().put("type","text").put("text",content));}
                            if(!thinking.isEmpty())progress.accept(new JSONObject().put("type","reasoning").put("text",thinking));
                        }
                    }
                }
                if(!ended)throw new IllegalStateException("模型响应中断，请重试");if(text.toString().trim().isEmpty())throw new IllegalStateException("模型暂未返回解读内容，请重试");
                call.check();return new JSONObject().put("text",text.toString()).put("model",actual);
            }
            String raw = stream == null ? "{}" : new String(MainActivity.read(stream), StandardCharsets.UTF_8);
            JSONObject result;
            try { result = new JSONObject(raw); } catch (Exception error) { throw new IllegalStateException("模型服务没有返回有效内容（HTTP " + status + "）"); }
            if (status >= 400) throw new IllegalStateException(status == 401 || status == 403 ? "模型账号未通过验证，请检查 Key 和服务权限" : "模型服务暂时无法完成请求（HTTP " + status + "）");
            JSONArray choices=result.optJSONArray("choices");
            JSONObject choice=choices==null?null:choices.optJSONObject(0);
            ModelCompletion.check(result,choice,null);
            String text;
            if (protocol.equals("anthropic")) text = textBlocks(result.optJSONArray("content"));
            else if (protocol.equals("responses")) {
                ResponsesStream.checkComplete(result);text=ResponsesStream.outputText(result);
            } else {
                JSONObject message=choice==null?null:choice.optJSONObject("message");
                Object content = message == null ? "" : message.opt("content"); text = content instanceof JSONArray ? textBlocks((JSONArray)content) : content instanceof String ? (String)content : "";
            }
            if (text.trim().isEmpty()) throw new IllegalStateException("模型暂未返回解读内容，请重试");
            if(streaming)progress.accept(new JSONObject().put("type","text").put("text",text));
            call.check();return new JSONObject().put("text", text).put("model", result.optString("model", model));
        } finally { connection.disconnect(); }
    }
    private static String streamString(JSONObject object,String key){Object value=object.opt(key);return value instanceof String?(String)value:"";}
    private static String textBlocks(JSONArray blocks) {
        StringBuilder value = new StringBuilder(); if (blocks != null) for (int i=0;i<blocks.length();i++) { JSONObject block=blocks.optJSONObject(i); if (block != null) value.append(block.optString("text", "")); } return value.toString();
    }
}
