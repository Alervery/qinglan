package com.qinglan.qimen;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;

/** Responses SSE reader. Only a completed event completes a streamed report. */
final class ResponsesStream {
    static void checkComplete(JSONObject response) {
        if (response.optString("status").equals("incomplete")) throw new IllegalStateException("模型输出未完成，请重试");
        if (response.optString("status").equals("failed") || !response.isNull("error")) throw new IllegalStateException("模型服务返回错误");
    }
    static String outputText(JSONObject response) {
        String direct=response.optString("output_text","");if(!direct.isEmpty())return direct;
        StringBuilder text=new StringBuilder();JSONArray output=response.optJSONArray("output");
        if(output!=null)for(int i=0;i<output.length();i++){
            JSONObject item=output.optJSONObject(i);JSONArray parts=item==null?null:item.optJSONArray("content");
            if(parts!=null)for(int j=0;j<parts.length();j++){JSONObject part=parts.optJSONObject(j);if(part!=null&&part.optString("type").equals("output_text"))text.append(part.optString("text",""));}
        }
        return text.toString();
    }
    static JSONObject read(InputStream input,String model,Runnable check,Consumer<JSONObject> progress)throws Exception {
        ResponsesStream state=new ResponsesStream(model,progress);
        try(BufferedReader reader=new BufferedReader(new InputStreamReader(input,StandardCharsets.UTF_8))){
            StringBuilder data=new StringBuilder();String line;
            while((line=reader.readLine())!=null){
                check.run();
                if(line.isEmpty()){state.event(data.toString());data.setLength(0);if(state.ended)break;}
                else if(line.startsWith("data:")){if(data.length()>0)data.append('\n');data.append(line.substring(5).trim());}
            }
            if(data.length()>0)state.event(data.toString());
        }
        check.run();if(!state.ended)throw new IllegalStateException("模型响应中断，请重试");
        if(state.text.toString().trim().isEmpty())throw new IllegalStateException("模型暂未返回解读内容，请重试");
        return new JSONObject().put("text",state.text.toString()).put("model",state.model);
    }
    private String model;private boolean ended;private final StringBuilder text=new StringBuilder();private final Consumer<JSONObject> progress;
    private ResponsesStream(String model,Consumer<JSONObject> progress){this.model=model;this.progress=progress;}
    private void append(String value)throws Exception{if(!value.isEmpty()){text.append(value);progress.accept(new JSONObject().put("type","text").put("text",value));}}
    private void event(String data)throws Exception {
        if(data.isEmpty()||data.equals("[DONE]"))return;
        JSONObject event=new JSONObject(data);String type=event.optString("type");JSONObject response=event.optJSONObject("response");
        if(response!=null)model=response.optString("model",model);
        if(type.equals("error")||!event.isNull("error")||type.equals("response.failed"))throw new IllegalStateException("模型服务返回错误");
        if(type.equals("response.incomplete"))throw new IllegalStateException("模型输出未完成，请重试");
        if(type.equals("response.output_text.delta"))append(event.optString("delta",""));
        if(type.equals("response.reasoning_summary_text.delta"))progress.accept(new JSONObject().put("type","reasoning").put("text",event.optString("delta","")));
        if(type.equals("response.completed")){if(response!=null){checkComplete(response);if(text.length()==0)append(outputText(response));}ended=true;}
    }
}
