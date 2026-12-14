package com.qinglan.qimen;

import android.webkit.JavascriptInterface;
import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

final class NativeBridge {
    private final MainActivity activity;
    private final Vault vault;
    private final ModelClient models;
    private final ExecutorService control=Executors.newSingleThreadExecutor();
    private final ExecutorService inference=new ThreadPoolExecutor(2,2,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(6));
    NativeBridge(MainActivity activity,Vault vault) { this.activity=activity; this.vault=vault; models=new ModelClient(vault); }
    @JavascriptInterface public void postMessage(String raw) {
        String id;
        JSONObject request;
        try { request=new JSONObject(raw); id=request.getString("id"); } catch(Exception error){return;}
        final String requestId=id;
        if(!activity.isLocalPage()) { activity.reply(requestId,null,"仅青岚本地页面可访问手机能力");return; }
        JSONObject immediateArgs=request.optJSONObject("args");
        // Cancellation cannot wait behind two long-running model calls.
        if(request.optString("method").equals("infer.cancel")){activity.reply(requestId,models.cancel(immediateArgs==null?"":immediateArgs.optString("requestId")),null);return;}
        if(request.optString("method").equals("document.create")){activity.documents.create(requestId,immediateArgs);return;}
        if(request.optString("method").equals("notifications.requestPermission")){activity.requestNotebookNotificationPermission(requestId);return;}
        // Foreground feedback must not queue behind long model requests.
        if(request.optString("method").equals("direction.feedback")||request.optString("method").equals("direction.feedback.stop")){
            try{
                boolean stop=request.optString("method").equals("direction.feedback.stop");
                if(stop)activity.stopDirectionFeedback();else activity.directionFeedback(immediateArgs==null?"gold":immediateArgs.optString("tone","gold"),immediateArgs==null?"":immediateArgs.optString("targetId",""),immediateArgs==null||immediateArgs.optBoolean("haptic",true),immediateArgs==null||immediateArgs.optBoolean("sound",true));
                activity.reply(requestId,new JSONObject().put(stop?"stopped":"requested",true),null);
            }catch(Exception error){activity.reply(requestId,null,"方向提示未能播放");}
            return;
        }
        boolean infer=request.optString("method").equals("infer");
        if(infer)models.prepare(requestId,immediateArgs==null?"":immediateArgs.optString("analysisScope"));
        try{(infer?inference:control).execute(()->{
            try {
                String method=request.getString("method"); JSONObject args=request.optJSONObject("args"); if(args==null) args=new JSONObject();
                Object result;
                switch(method) {
                    case "infer": {
                        ProgressBatch batch=new ProgressBatch(event->activity.progress(requestId,event),android.os.SystemClock::elapsedRealtime);
                        try{result=models.infer(args.optString("prompt",""),args.optString("analysisScope"),requestId,args,batch);}
                        finally{batch.flush();}
                        break;
                    }
                    case "modelSettings.get": result=models.settings();break;
                    case "modelSettings.save": result=models.save(args);break;
                    case "status": JSONObject status=models.settings();result=new JSONObject().put("ready",status.optBoolean("hasKey")).put("model",status.optString("model")).put("requestedRefreshRate",activity.requestedRefreshRate());break;
                    case "document.append": case "document.finish": case "document.cancel":
                        result=activity.documents.accept(method,args);break;
                    case "localSettings.get": result=sharedSettings(null);break;
                    case "localSettings.write": result=sharedSettings(args);break;
                    case "cloudSettings.get":
                        if(!BuildConfig.CLOUD)throw new IllegalArgumentException("此版本在本机排盘");
                        String saved=vault.get("cloudPilotConnection","");
                        result=saved.isEmpty()?JSONObject.NULL:new JSONObject(saved);
                        break;
                    case "cloudSettings.save":
                        if(!BuildConfig.CLOUD)throw new IllegalArgumentException("此版本在本机排盘");
                        String url=args.optString("url"),token=args.optString("token");
                        if(!url.startsWith("https://")||url.length()>1024||!token.matches("[A-Za-z0-9_-]{32,80}"))throw new IllegalArgumentException("云端地址或邀请码无效");
                        vault.put("cloudPilotConnection",new JSONObject().put("url",url).put("token",token).toString());
                        result=new JSONObject().put("saved",true);
                        break;
                    case "notifications.status": result=NotebookReminder.status(activity);break;
                    case "notifications.replace": result=NotebookReminder.replace(activity,vault,args);break;
                    case "compass.start": activity.setCompass(true);result=new JSONObject().put("active",true);break;
                    case "compass.stop": activity.setCompass(false);result=new JSONObject().put("active",false);break;
                    case "map.settings.get": result=mapSettings(args,false);break;
                    case "map.settings.save": result=mapSettings(args,true);break;
                    case "map.open": activity.openMap(args);result=new JSONObject().put("opened",true);break;
                    case "map.update": activity.updateMap(args);result=new JSONObject().put("updated",MapActivity.current!=null);break;
                    default: throw new IllegalArgumentException("手机端不支持此操作："+method);
                }
                activity.reply(requestId,result,null);
            }catch(Exception error){activity.reply(requestId,null,error.getMessage()==null?"手机操作未完成":error.getMessage());}
        });}catch(RejectedExecutionException error){
            if(infer)models.discard(requestId);
            activity.reply(requestId,null,"当前请求较多，请稍后重试");
        }
    }
    private JSONObject mapSettings(JSONObject args,boolean save)throws Exception{
        String provider=MapProviders.normalize(args.optString("provider",vault.get("mapProvider",MapProviders.BAIDU)));
        if(save){String key=args.optString("apiKey").trim();if(!key.isEmpty())vault.put(MapProviders.keyName(provider),key);if(args.optBoolean("select",false))vault.put("mapProvider",provider);}
        return new JSONObject().put("provider",provider).put("hasKey",!MapProviders.key(vault,provider).isEmpty()).put("baiduHasKey",!MapProviders.key(vault,MapProviders.BAIDU).isEmpty()).put("amapHasKey",!MapProviders.key(vault,MapProviders.AMAP).isEmpty());
    }
    private synchronized JSONObject sharedSettings(JSONObject args) throws Exception {
        JSONObject state=new JSONObject(vault.get("sharedSettings","{\"version\":1,\"profile\":null,\"settings\":null}"));
        if(args==null) return state;
        String operation=args.optString("operation");
        if(operation.equals("bootstrap")) {
            boolean changed=false;
            for(String section:new String[]{"profile","settings"}) if(state.isNull(section) && args.optJSONObject(section)!=null){changed=true;state.put(section,new JSONObject().put("revision",1).put("updatedAt",Instant.now().toString()).put("value",args.getJSONObject(section)));
            }
            if(!changed)return state;
        } else if(operation.equals("save") || operation.equals("clearProfile")) {
            String section=operation.equals("clearProfile")?"profile":args.optString("section"); if(!section.equals("profile")&&!section.equals("settings"))throw new IllegalArgumentException("资料分类不正确");
            JSONObject existing=state.optJSONObject(section); int revision=existing==null?0:existing.optInt("revision");
            if(revision!=args.optInt("revision",-1))throw new IllegalStateException("手机资料已更新，请重新载入后再保存");
            JSONObject value=args.optJSONObject("value");
            if(operation.equals("clearProfile")) value=new JSONObject("{\"birthMonth\":\"\",\"birthDate\":\"\",\"birthTime\":\"\",\"gender\":\"\",\"surname\":\"\",\"birthCity\":\"\",\"currentCity\":\"\",\"birthPlace\":null,\"residencePlace\":null,\"birthFold\":\"reject\"}");
            if(value==null)throw new IllegalArgumentException("资料内容为空");
            state.put(section,new JSONObject().put("revision",revision+1).put("updatedAt",Instant.now().toString()).put("value",value));
        } else throw new IllegalArgumentException("资料操作不正确");
        vault.put("sharedSettings",state.toString());return state;
    }
    void destroy(){models.cancelAll();inference.shutdownNow();control.shutdownNow();}
}
