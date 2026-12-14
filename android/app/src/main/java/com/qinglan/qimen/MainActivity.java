package com.qinglan.qimen;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.content.res.Configuration;
import android.net.Uri;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.view.WindowManager;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.util.Log;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashSet;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    static final String HOST="appassets.androidplatform.net";
    private static final String START_URL="https://"+HOST+"/index.html?view=mobile",WEB_STATE="qinglan.web.history",PAGE_URL="qinglan.web.url";
    private static final int SUGGESTION_PICTURES=7104,CHART_FILE=7106;
    final DocumentExport documents=new DocumentExport(this);
    private WebView web;
    private NativeBridge bridge;
    private HeadingSource heading;
    private final LatestValueDelivery<JSONObject> headingDelivery=new LatestValueDelivery<>();
    private DirectionFeedback directionFeedback;
    private Vault vault;
    private Configuration lastConfiguration;
    private String lastLocalUrl=START_URL;
    private boolean resumed;
    private volatile boolean localPage=true;
    private volatile float requestedRefreshRate=60f;
    private String notebookPermissionRequest;
    private ConnectivityManager cloudNetwork;
    private ConnectivityManager.NetworkCallback cloudNetworkCallback;
    private ConnectivityManager.NetworkCallback cloudPhysicalNetworks;
    private ValueCallback<Uri[]> pictureResult;
    private JSONObject pendingMapInput;
    static MainActivity current;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        // A launcher tap resumes the existing task, including its native map.
        // It must not add another WebView and sensor owner above that task.
        if(!isTaskRoot()&&getIntent()!=null&&Intent.ACTION_MAIN.equals(getIntent().getAction())&&getIntent().hasCategory(Intent.CATEGORY_LAUNCHER)){finish();return;}
        if(!UpgradeArchive.ready(this)){prepareUpgrade(state);return;}
        initialize(state);
    }
    private void prepareUpgrade(Bundle state){
        TextView note=new TextView(this);
        note.setGravity(android.view.Gravity.CENTER);
        note.setText("正在保存本机资料…");
        setContentView(note);
        new Thread(()->{
            boolean saved=UpgradeArchive.ensure(getApplicationContext());
            runOnUiThread(()->{
                if(isDestroyed()||isFinishing())return;
                if(saved){initialize(state);return;}
                Button retry=new Button(this);
                retry.setText("原资料仍保留。请检查手机存储空间，点此重新备份。");
                retry.setOnClickListener(view->prepareUpgrade(state));
                setContentView(retry);
            });
        },"qinglan-upgrade").start();
    }
    private void initialize(Bundle state){
        current=this;vault=new Vault(this);lastConfiguration=new Configuration(getResources().getConfiguration());
        if(BuildConfig.MEASUREMENT&&android.os.Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);}
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        requestHighRefresh();
        heading=new HeadingSource(this,this::queueHeading);
        if(state!=null)lastLocalUrl=localUrl(state.getString(PAGE_URL,START_URL));
        createWebView(state==null?null:state.getBundle(WEB_STATE));
        if(BuildConfig.CLOUD){
            cloudNetwork=getSystemService(ConnectivityManager.class);
            cloudNetworkCallback=new ConnectivityManager.NetworkCallback(){
                @Override public void onAvailable(Network network){cloudNetworkChanged();}
            };
            try{cloudNetwork.registerDefaultNetworkCallback(cloudNetworkCallback);}catch(SecurityException ignored){cloudNetworkCallback=null;}
            // A VPN can keep the same default Network while Wi-Fi/cellular changes beneath it.
            cloudPhysicalNetworks=new ConnectivityManager.NetworkCallback(){
                @Override public void onAvailable(Network network){cloudNetworkChanged();}
                @Override public void onLost(Network network){cloudNetworkChanged();}
            };
            NetworkRequest physical=new NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN).build();
            try{cloudNetwork.registerNetworkCallback(physical,cloudPhysicalNetworks);}catch(SecurityException ignored){cloudPhysicalNetworks=null;}
        }
        if(resumed){web.onResume();heading.resumed(true);}
        lifecycle("created restored="+(state!=null));
    }
    private String localUrl(String value){try{Uri uri=Uri.parse(value);if("https".equals(uri.getScheme())&&HOST.equals(uri.getHost()))return value;}catch(Exception ignored){}return START_URL;}
    private void createWebView(Bundle history) {
        headingDelivery.reset();
        web=new WebView(this);WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG||BuildConfig.CLOUD_DIAGNOSTICS);
        directionFeedback=new DirectionFeedback(this,web);
        if(android.os.Build.VERSION.SDK_INT>=35)web.setRequestedFrameRate(requestedRefreshRate);
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(true);web.getSettings().setSupportMultipleWindows(false);
        bridge=new NativeBridge(this,vault);web.addJavascriptInterface(bridge,"QinglanNative");
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params){
                if(view!=web||!localPage||params.isCaptureEnabled())return false;
                boolean images=false,chart=false;
                for(String type:params.getAcceptTypes())if(type!=null){
                    images|=type.startsWith("image/");
                    chart|=type.equals("application/json")||type.equals(".json");
                }
                if(chart){
                    finishPictures(null);pictureResult=result;
                    Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
                    picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try{startActivityForResult(picker,CHART_FILE);}
                    catch(android.content.ActivityNotFoundException error){finishPictures(null);}
                    return true;
                }
                if(!BuildConfig.CLOUD||!images)return false;
                finishPictures(null);pictureResult=result;
                boolean multiple=params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
                if(android.os.Build.VERSION.SDK_INT>=33){
                    Intent photos=new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES).setType("image/*");
                    if(multiple)photos.putExtra(android.provider.MediaStore.EXTRA_PICK_IMAGES_MAX,3);
                    try{startActivityForResult(photos,SUGGESTION_PICTURES);return true;}catch(android.content.ActivityNotFoundException ignored){}
                }
                Intent files=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                files.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);
                files.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try{startActivityForResult(files,SUGGESTION_PICTURES);}
                catch(android.content.ActivityNotFoundException ignored){finishPictures(null);}
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();if(!HOST.equals(uri.getHost()))return null;
                String path=uri.getPath();if(path==null || path.equals("/"))path="/index.html";
                if(path.startsWith("/api/"))return response("application/json","{\"error\":\"此手机接口需通过原生桥调用\"}".getBytes(StandardCharsets.UTF_8));
                if(path.contains(".."))return response("text/plain",new byte[0]);
                try {
                    if(!path.endsWith("index.html"))return new WebResourceResponse(mime(path),null,getAssets().open("web"+path));
                    byte[] data=read(getAssets().open("web"+path));
                    String html=new String(data,StandardCharsets.UTF_8),prelude=new String(read(getAssets().open("native-bootstrap.js")),StandardCharsets.UTF_8);
                    data=html.replace("<head>","<head><script>"+prelude+"</script>").getBytes(StandardCharsets.UTF_8);
                    return response(mime(path),data);
                }catch(Exception error){return response("text/plain","本地页面资源缺失，请重新安装完整版本".getBytes(StandardCharsets.UTF_8));}
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();if(HOST.equals(uri.getHost()))return false;
                if("https".equals(uri.getScheme())||"http".equals(uri.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception ignored){}
                return true;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){headingDelivery.reset();localPage=url.startsWith("https://"+HOST+"/");if(localPage)lastLocalUrl=localUrl(url);else finishPictures(null);}
            @Override public void doUpdateVisitedHistory(WebView view,String url,boolean isReload){if(url!=null&&url.startsWith("https://"+HOST+"/"))lastLocalUrl=localUrl(url);}
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                // This is an actual lost renderer, not a fold/configuration change.
                lifecycle("renderer_gone crashed="+detail.didCrash());
                if(view!=web){disposeWebView(view);return true;}
                if(directionFeedback!=null){directionFeedback.destroy();directionFeedback=null;}
                if(heading!=null)heading.resumed(false);
                if(bridge!=null){bridge.destroy();bridge=null;}
                finishPictures(null);web=null;disposeWebView(view);showRendererRecovery();return true;
            }
        });
        setContentView(web);
        android.webkit.WebBackForwardList restored=history==null?null:web.restoreState(history);
        if(restored==null||restored.getCurrentItem()==null||!localUrl(restored.getCurrentItem().getUrl()).equals(restored.getCurrentItem().getUrl()))web.loadUrl(lastLocalUrl);
        directionFeedback.resumed(resumed);
    }
    private void disposeWebView(WebView view){ViewGroup parent=(ViewGroup)view.getParent();if(parent!=null)parent.removeView(view);view.removeJavascriptInterface("QinglanNative");view.destroy();}
    private void showRendererRecovery(){
        if(isFinishing()||isDestroyed())return;
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setGravity(android.view.Gravity.CENTER);panel.setPadding(40,40,40,40);
        TextView text=new TextView(this);text.setText("画面已暂停，资料和设置仍保留。恢复后可以继续查看。");panel.addView(text);
        Button retry=new Button(this);retry.setText("恢复画面");retry.setOnClickListener(view->{createWebView(null);if(heading!=null)heading.resumed(resumed);});panel.addView(retry);setContentView(panel);
    }
    private void lifecycle(String message){if(BuildConfig.DEBUG)Log.i("QinglanLifecycle",message+" activity="+System.identityHashCode(this)+" web="+(web==null?0:System.identityHashCode(web)));}
    private void cloudNetworkChanged(){runOnUiThread(()->{if(BuildConfig.CLOUD&&resumed&&localPage)event("qinglan-cloud-network-changed",new JSONObject());});}
    private void finishPictures(Uri[] items){
        ValueCallback<Uri[]> callback=pictureResult;pictureResult=null;
        if(callback!=null)callback.onReceiveValue(items);
    }
    private void addPicture(LinkedHashSet<Uri> selected,Uri uri){
        if(uri==null||!"content".equals(uri.getScheme())||uri.getAuthority()==null)return;
        ProviderInfo provider=getPackageManager().resolveContentProvider(uri.getAuthority(),0);
        if(provider!=null&&provider.applicationInfo.uid==android.os.Process.myUid())return;
        if(checkUriPermission(uri,android.os.Process.myPid(),android.os.Process.myUid(),Intent.FLAG_GRANT_READ_URI_PERMISSION)!=PackageManager.PERMISSION_GRANTED)return;
        selected.add(uri);
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==DocumentExport.CREATE){documents.chosen(resultCode,data);return;}
        if((requestCode!=SUGGESTION_PICTURES&&requestCode!=CHART_FILE)||pictureResult==null)return;
        if(resultCode!=RESULT_OK||data==null||!localPage||web==null){finishPictures(null);return;}
        LinkedHashSet<Uri> selected=new LinkedHashSet<>();
        addPicture(selected,data.getData());
        ClipData clips=requestCode==CHART_FILE?null:data.getClipData();
        if(clips!=null)for(int i=0;i<Math.min(clips.getItemCount(),4);i++)addPicture(selected,clips.getItemAt(i).getUri());
        finishPictures(selected.isEmpty()?null:selected.toArray(new Uri[0]));
    }
    boolean isLocalPage(){return localPage;}
    void requestNotebookNotificationPermission(String id){runOnUiThread(()->{
        if(android.os.Build.VERSION.SDK_INT<33&&!NotebookReminder.allowed(this)){
            try{startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));reply(id,NotebookReminder.status(this),null);}catch(Exception error){reply(id,null,"请在手机设置中开启青岚通知");}return;
        }
        if(NotebookReminder.allowed(this)||android.os.Build.VERSION.SDK_INT<33){try{reply(id,NotebookReminder.status(this),null);}catch(Exception error){reply(id,null,"通知状态未能读取");}return;}
        if(notebookPermissionRequest!=null){reply(id,null,"通知权限请求正在进行");return;}
        notebookPermissionRequest=id;requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},7103);
    });}
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants){super.onRequestPermissionsResult(requestCode,permissions,grants);if(requestCode==7103&&notebookPermissionRequest!=null){String id=notebookPermissionRequest;notebookPermissionRequest=null;try{reply(id,NotebookReminder.status(this),null);}catch(Exception error){reply(id,null,"通知权限状态未能读取");}}}
    void setCompass(boolean active){runOnUiThread(()->{if(active||BuildConfig.MEASUREMENT)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);heading.enable(active);});}
    void updateLocation(android.location.Location location){if(heading!=null)heading.location(location);}
    void progress(String id,JSONObject event){try{JSONObject body=new JSONObject().put("id",id).put("progress",event);evaluate("window.__qinglanNativeReceive&&window.__qinglanNativeReceive("+JSONObject.quote(body.toString())+")");}catch(Exception ignored){}}
    void reply(String id,Object result,String error){try{JSONObject body=new JSONObject().put("id",id);if(error==null)body.put("result",result);else body.put("error",error);evaluate("window.__qinglanNativeReceive&&window.__qinglanNativeReceive("+JSONObject.quote(body.toString())+")");}catch(Exception ignored){}}
    private void queueHeading(JSONObject value){runOnUiThread(()->{if(!resumed||web==null||!localPage)return;headingDelivery.offer(value);deliverHeading();});}
    private void deliverHeading(){
        if(!resumed||web==null||!localPage){headingDelivery.reset();return;}
        JSONObject value=headingDelivery.take();if(value==null)return;
        long generation=headingDelivery.generation();WebView target=web;
        target.evaluateJavascript("window.dispatchEvent(new CustomEvent('qinglan-heading',{detail:"+value+"}))",ignored->{if(web==target&&headingDelivery.complete(generation))deliverHeading();});
    }
    void event(String name,JSONObject value){evaluate("window.dispatchEvent(new CustomEvent("+JSONObject.quote(name)+",{detail:"+value+"}))");}
    private void evaluate(String js){runOnUiThread(()->{if(web!=null && localPage)web.evaluateJavascript(js,null);});}
    JSONObject takeMapInput(){
        JSONObject value=pendingMapInput;pendingMapInput=null;
        return value==null?new JSONObject():value;
    }
    void openMap(JSONObject input){
        runOnUiThread(()->{
            if(isFinishing()||isDestroyed())return;
            pendingMapInput=input;
            try{startActivity(new Intent(this,MapActivity.class));}
            catch(RuntimeException error){pendingMapInput=null;mapChanged(new JSONObject());}
        });
    }
    void updateMap(JSONObject input){runOnUiThread(()->{if(MapActivity.current!=null)MapActivity.current.updateSnapshot(input);});}
    void mapChanged(JSONObject value){event("qinglan-map-change",value);}
    void directionFeedback(boolean haptic,boolean sound){directionFeedback("gold","",haptic,sound);}
    void directionFeedback(String tone,String targetId,boolean haptic,boolean sound){runOnUiThread(()->{if(directionFeedback!=null&&localPage)directionFeedback.updateState(tone,targetId,haptic,sound);});}
    void stopDirectionFeedback(){runOnUiThread(()->{if(directionFeedback!=null)directionFeedback.stop();});}
    Vault vault(){return vault;}
    float requestedRefreshRate(){return requestedRefreshRate;}
    private void requestHighRefresh(){
        android.view.Display display=getWindowManager().getDefaultDisplay();android.view.Display.Mode active=display.getMode();int id=0;
        java.util.ArrayList<Float> compatible=new java.util.ArrayList<>();for(android.view.Display.Mode mode:display.getSupportedModes())if(mode.getPhysicalWidth()==active.getPhysicalWidth()&&mode.getPhysicalHeight()==active.getPhysicalHeight())compatible.add(mode.getRefreshRate());
        float[] rates=new float[compatible.size()];for(int i=0;i<rates.length;i++)rates[i]=compatible.get(i);float best=AppRefreshPolicy.target(rates);
        for(android.view.Display.Mode mode:display.getSupportedModes())if(mode.getPhysicalWidth()==active.getPhysicalWidth()&&mode.getPhysicalHeight()==active.getPhysicalHeight()&&Math.abs(mode.getRefreshRate()-best)<.5f){id=mode.getModeId();break;}
        requestedRefreshRate=best;WindowManager.LayoutParams attributes=getWindow().getAttributes();attributes.preferredDisplayModeId=id;attributes.preferredRefreshRate=best;getWindow().setAttributes(attributes);if(web!=null&&android.os.Build.VERSION.SDK_INT>=35)web.setRequestedFrameRate(best);
    }
    static byte[] read(InputStream input)throws Exception{try(InputStream in=input;ByteArrayOutputStream output=new ByteArrayOutputStream()){byte[] buffer=new byte[16384];int count;while((count=in.read(buffer))!=-1)output.write(buffer,0,count);return output.toByteArray();}}
    private static WebResourceResponse response(String mime,byte[] data){return new WebResourceResponse(mime,"UTF-8",new ByteArrayInputStream(data));}
    private static String mime(String path){if(path.endsWith(".html"))return "text/html";if(path.endsWith(".js"))return "text/javascript";if(path.endsWith(".css"))return "text/css";if(path.endsWith(".json"))return "application/json";if(path.endsWith(".svg"))return "image/svg+xml";if(path.endsWith(".png"))return "image/png";if(path.endsWith(".webp"))return "image/webp";if(path.endsWith(".jpg"))return "image/jpeg";if(path.endsWith(".woff2"))return "font/woff2";return "application/octet-stream";}
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);lifecycle("existing_task_resumed");}
    @Override protected void onSaveInstanceState(Bundle state){
        if(web!=null){Bundle history=new Bundle();if(web.saveState(history)!=null)state.putBundle(WEB_STATE,history);}
        state.putString(PAGE_URL,lastLocalUrl);super.onSaveInstanceState(state);
    }
    @Override protected void onResume(){super.onResume();current=this;resumed=true;if(web!=null)web.onResume();if(heading!=null)heading.resumed(true);if(directionFeedback!=null)directionFeedback.resumed(true);cloudNetworkChanged();}
    @Override public void onConfigurationChanged(Configuration configuration){
        int changes=lastConfiguration==null?0:lastConfiguration.diff(configuration);lastConfiguration=new Configuration(configuration);
        super.onConfigurationChanged(configuration);requestHighRefresh();
        // WebView receives the new layout through the existing View tree. Do not
        // load a URL, clear data, or create another document during a fold.
        if(web!=null)web.requestLayout();
        lifecycle("configuration_changed changes=0x"+Integer.toHexString(changes)+" widthDp="+configuration.screenWidthDp+" heightDp="+configuration.screenHeightDp+" density="+configuration.densityDpi);
        try{event("qinglan-native-configuration",new JSONObject().put("widthDp",configuration.screenWidthDp).put("heightDp",configuration.screenHeightDp).put("densityDpi",configuration.densityDpi));}catch(Exception ignored){}
    }
    @Override protected void onPause(){headingDelivery.reset();resumed=false;if(directionFeedback!=null)directionFeedback.resumed(false);if(heading!=null)heading.resumed(false);if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){documents.close();lifecycle("destroyed changingConfiguration="+isChangingConfigurations());if(cloudNetwork!=null&&cloudNetworkCallback!=null)cloudNetwork.unregisterNetworkCallback(cloudNetworkCallback);if(cloudNetwork!=null&&cloudPhysicalNetworks!=null)cloudNetwork.unregisterNetworkCallback(cloudPhysicalNetworks);finishPictures(null);if(current==this)current=null;if(directionFeedback!=null)directionFeedback.destroy();if(heading!=null)heading.destroy();if(bridge!=null)bridge.destroy();if(web!=null){disposeWebView(web);web=null;}super.onDestroy();}
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
}
