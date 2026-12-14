package com.qinglan.qimen;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Point;
import android.graphics.RectF;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import com.qinglan.qimen.MapAdapter.GeoPoint;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Map coordinates and the compass pivot are owned here, independently of the casting place. */
public final class MapActivity extends Activity implements LocationListener {
    static volatile MapActivity current;
    private MapAdapter map;
    private String provider=MapProviders.BAIDU;
    private Button providerButton;
    private MapAdapter.Camera previousCamera;
    private boolean pointsLoaded,satellite;
    private CompassOverlay overlay;
    private TextView status;
    private TextView reference;
    private FrameLayout mapFrame;
    private Vault vault;
    private JSONObject input;
    private MapPlate plate;
    private long generation;
    private final java.util.concurrent.ThreadPoolExecutor decoder=new java.util.concurrent.ThreadPoolExecutor(
        1,1,0,java.util.concurrent.TimeUnit.SECONDS,new java.util.concurrent.ArrayBlockingQueue<>(1),
        new java.util.concurrent.ThreadPoolExecutor.DiscardOldestPolicy());
    private static final class SavedMap {
        final JSONObject input;final MapPlate plate;
        SavedMap(JSONObject input,MapPlate plate){this.input=input;this.plate=plate;}
    }
    private final JSONArray candidates=new JSONArray();
    private GeoPoint pivot;
    private boolean choosePivot=true;
    private boolean refreshRequested;
    private LocationManager locations;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);current=this;vault=new Vault(this);SavedMap previous=(SavedMap)getLastNonConfigurationInstance();
        JSONObject initial=MainActivity.current==null?new JSONObject():MainActivity.current.takeMapInput();
        if(previous!=null){input=previous.input;plate=previous.plate;}
        else{
            input=new JSONObject();
            try{input=new JSONObject(initial,new String[]{"provider","place","candidates","pivot","source"});}
            catch(Exception ignored){}
        }
        try{provider=MapProviders.normalize(input.optString("provider",vault.get("mapProvider",MapProviders.BAIDU)));}catch(Exception ignored){}
        if(BuildConfig.MEASUREMENT&&android.os.Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);}
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        android.view.Display display=getWindowManager().getDefaultDisplay();android.view.Display.Mode active=display.getMode();android.view.WindowManager.LayoutParams attributes=getWindow().getAttributes();float rate=active.getRefreshRate();for(android.view.Display.Mode mode:display.getSupportedModes())if(mode.getPhysicalWidth()==active.getPhysicalWidth()&&mode.getPhysicalHeight()==active.getPhysicalHeight()&&mode.getRefreshRate()>rate){rate=mode.getRefreshRate();attributes.preferredDisplayModeId=mode.getModeId();attributes.preferredRefreshRate=rate;}getWindow().setAttributes(attributes);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.rgb(246,247,240));
        root.setOnApplyWindowInsetsListener((view,insets)->{view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        LinearLayout top=new LinearLayout(this);top.setGravity(Gravity.CENTER_VERTICAL);Button back=button("返回",v->finish());top.addView(back);providerButton=button("地图："+MapProviders.name(provider),v->providerDialog());top.addView(providerButton);
        EditText search=new EditText(this);search.setSingleLine(true);search.setHint("搜索城市、小区或地址");top.addView(search,new LinearLayout.LayoutParams(0,dp(52),1));top.addView(button("搜索",v->search(search.getText().toString())));root.addView(top);
        reference=new TextView(this);reference.setPadding(16,4,16,4);reference.setTextSize(12);root.addView(reference);updateReference();
        status=new TextView(this);status.setPadding(16,8,16,8);status.setText("点击地图选择立极点；该点不会改写起局地点");root.addView(status);
        mapFrame=new FrameLayout(this);root.addView(mapFrame,new LinearLayout.LayoutParams(-1,0,1));
        LinearLayout tools=new LinearLayout(this);tools.setGravity(Gravity.CENTER);
        tools.addView(button("选立极点",v->{choosePivot=true;status.setText("请点击地图，设置比较方向的参考中心");}));
        tools.addView(button("加候选",v->{choosePivot=false;status.setText("请点击地图添加候选地点");}));
        tools.addView(button("定位",v->locate()));
        tools.addView(button("卫星图",v->{if(map!=null){satellite=!satellite;map.satellite(satellite);}}));
        tools.addView(button("北朝上",v->{if(map!=null){MapAdapter.Camera c=map.camera();map.move(new MapAdapter.Camera(c.center,c.zoom,0),true);}}));root.addView(tools);
        root.addView(slider("罗盘透明度",70,20,100,value->{if(overlay!=null){overlay.alpha=value/100f;overlay.invalidate();}}));
        root.addView(slider("罗盘大小",42,15,65,value->{if(overlay!=null){overlay.radiusFraction=value/100f;overlay.invalidate();}}));
        LinearLayout bottom=new LinearLayout(this);bottom.setGravity(Gravity.CENTER);bottom.addView(button("候选地点",v->showCandidates()));bottom.addView(button("更新盘面",v->{refreshRequested=true;finish();}));bottom.addView(button("地图 Key",v->keyDialog()));root.addView(bottom);
        setContentView(root);
        if(previous==null&&initial.has("overlayDataUrl"))updateSnapshot(initial);
        overlay=new CompassOverlay();overlay.setClickable(false);overlay.setFocusable(false);
        openProvider(state==null?null:state.getBundle("providerState"));
    }
    private void providerDialog(){new AlertDialog.Builder(this).setTitle("选择地图").setSingleChoiceItems(new String[]{"百度地图","高德地图"},MapProviders.AMAP.equals(provider)?1:0,(d,w)->{d.dismiss();switchProvider(w==0?MapProviders.BAIDU:MapProviders.AMAP);}).setNegativeButton("关闭",null).show();}
    private void switchProvider(String next){
        if(next.equals(provider)&&map!=null)return;
        if(map!=null){previousCamera=map.camera();map.pause();map.destroy();map=null;}
        if(locations!=null)locations.removeUpdates(this);
        mapFrame.removeAllViews();provider=MapProviders.normalize(next);providerButton.setText("地图："+MapProviders.name(provider));
        try{vault.put("mapProvider",provider);}catch(Exception error){status.setText("地图选择未能保存");}
        openProvider(null);
    }
    private void openProvider(Bundle state){try{
        String key=MapProviders.key(vault,provider);
        if(key.isEmpty()&&MapProviders.AMAP.equals(provider))key=getPackageManager().getApplicationInfo(getPackageName(),PackageManager.GET_META_DATA).metaData.getString("com.amap.api.v2.apikey","");
        if(key.isEmpty()){status.setText(MapProviders.name(provider)+"地图尚未配置开发者 Key。可配置，或切换另一家地图。");keyDialog();return;}
        consentThenStart(key,state);
    }catch(Exception error){status.setText(MapProviders.name(provider)+"地图初始化未完成，请检查地图设置");}}
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private Button button(String text,View.OnClickListener listener){Button button=new Button(this);button.setText(text);button.setTextSize(12);button.setMinWidth(dp(40));button.setPadding(dp(6),0,dp(6),0);button.setOnClickListener(listener);return button;}
    interface NumberChange{void change(int value);}
    private LinearLayout slider(String text,int start,int min,int max,NumberChange changed){LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);TextView label=new TextView(this);label.setText(text);label.setTextSize(12);label.setPadding(dp(16),0,dp(4),0);row.addView(label);SeekBar slider=new SeekBar(this);slider.setMax(max-min);slider.setProgress(start-min);slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar bar,int value,boolean fromUser){changed.change(min+value);}public void onStartTrackingTouch(SeekBar bar){}public void onStopTrackingTouch(SeekBar bar){}});row.addView(slider,new LinearLayout.LayoutParams(0,dp(40),1));return row;}
    private void consentThenStart(String key,Bundle state)throws Exception{
        final String selected=provider;
        if(MapProviders.consent(vault,selected)){startMap(key,state);return;}
        Button enable=button("启用"+MapProviders.name(selected)+"地图",v->{try{consentThenStart(key,state);}catch(Exception error){status.setText("地图暂未开启");}});mapFrame.removeAllViews();mapFrame.addView(enable,new FrameLayout.LayoutParams(-2,-2,Gravity.CENTER));
        new AlertDialog.Builder(this).setTitle("使用"+MapProviders.name(selected)+"地图").setMessage("地图和地址搜索由"+MapProviders.name(selected)+"提供。阅读其隐私说明后，可选择启用；定位权限稍后按需申请。切换到其他地图需要单独启用。")
            .setNeutralButton("隐私说明",(dialog,which)->startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,Uri.parse(MapProviders.privacy(selected)))))
            .setNegativeButton("暂不开启",(dialog,which)->status.setText("地图尚未启用；返回后仍可使用青岚罗盘和知识库"))
            .setPositiveButton("同意并启用",(dialog,which)->{try{if(!provider.equals(selected))return;vault.put(MapProviders.consentName(selected),"true");startMap(key,state);}catch(Exception error){status.setText("地图启动失败，请检查配置");}}).show();
    }
    private GeoPoint readPoint(JSONObject point)throws Exception{return MapPointData.read(point,map::fromWgs84);}
    private void startMap(String key,Bundle state)throws Exception{
        MapAdapter.Listener listener=new MapAdapter.Listener(){
            public void clicked(GeoPoint point){if(choosePivot){pivot=point;choosePivot=false;status.setText("立极点已固定。继续点地图添加候选地点，或拖动地图浏览。");}else addCandidate(point,"候选地点 "+(candidates.length()+1));updateMarkers();publish();}
            public void cameraChanged(){if(overlay!=null)overlay.invalidate();}
            public void loaded(){if(map==null)return;status.setText(MapProviders.name(provider)+"地图已打开 · "+(pivot==null?"请点击选择立极点":"立极点已载入，拖动地图不改变参考中心")+" · "+(input.optString("source").equals("ai")?"AI 解读":"机械分析")+(plate==null?" · 正在准备盘面":""));updateMarkers();publish();}
        };
        map=MapProviders.AMAP.equals(provider)?new AmapMapAdapter(this,key,state,listener):new BaiduMapAdapter(this,key,state,listener);
        mapFrame.removeAllViews();mapFrame.addView(map.view(),new FrameLayout.LayoutParams(-1,-1));mapFrame.addView(overlay,new FrameLayout.LayoutParams(-1,-1));
        if(!pointsLoaded){
            JSONObject explicit=input.optJSONObject("pivot"),center=explicit==null?input.optJSONObject("place"):explicit;
            if(center!=null&&center.has("latitude")&&center.has("longitude")){GeoPoint p=readPoint(center);previousCamera=new MapAdapter.Camera(p,12,0);if(explicit!=null){pivot=p;choosePivot=false;}}
            JSONArray previous=input.optJSONArray("candidates");if(previous!=null)for(int i=0;i<previous.length()&&candidates.length()<20;i++){JSONObject original=previous.optJSONObject(i);if(original==null)continue;try{candidates.put(MapPointData.normalize(original,map::fromWgs84));}catch(Exception error){status.setText("部分旧候选坐标无法载入，请重新选点");}}
            pointsLoaded=true;
        }
        if(previousCamera!=null)map.move(previousCamera,false);map.satellite(satellite);map.resume();updateMarkers();publish();
    }
    private void keyDialog(){
        final String selected=provider;EditText key=new EditText(this);key.setSingleLine(true);key.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);key.setHint(MapProviders.name(selected)+" Android "+(MapProviders.BAIDU.equals(selected)?"AK":"Key"));
        new AlertDialog.Builder(this).setTitle("配置"+MapProviders.name(selected)+"地图 Key").setMessage("为青岚包名 com.qinglan.qimen 和当前签名申请 Android SDK Key。百度和高德的 Key 分别保存，与模型 Key 独立。")
            .setView(key).setNegativeButton("取消",null).setPositiveButton("保存",(d,w)->{try{String value=key.getText().toString().trim();if(value.isEmpty())return;vault.put(MapProviders.keyName(selected),value);if(selected.equals(provider)){if(map!=null){previousCamera=map.camera();map.pause();map.destroy();map=null;}openProvider(null);}}catch(Exception error){status.setText("地图 Key 未能保存");}}).show();
    }
    private void search(String text){
        View focused=getCurrentFocus();if(focused!=null)((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(focused.getWindowToken(),0);
        if(map==null){status.setText("请先配置并启用地图");return;}if(text.trim().isEmpty())return;MapAdapter selected=map;
        map.search(text.trim(),(items,error)->runOnUiThread(()->{if(map!=selected||isFinishing())return;if(error!=null||items.isEmpty()){status.setText(error==null?"没有取得地址结果，可补充城市、小区或街道后重试":error);return;}
            String[] labels=new String[items.size()];for(int i=0;i<items.size();i++)labels[i]=items.get(i).title+" · "+items.get(i).address;
            new AlertDialog.Builder(this).setTitle("选择地址").setItems(labels,(d,w)->{MapAdapter.SearchItem item=items.get(w);map.move(new MapAdapter.Camera(item.point,16,0),true);new AlertDialog.Builder(this).setTitle(item.title).setItems(new String[]{"设为立极点","加入候选地点"},(dialog,index)->{if(index==0){pivot=item.point;choosePivot=false;status.setText("立极点已固定："+item.title+"。继续点地图添加候选地点。");}else addCandidate(item.point,item.title);updateMarkers();publish();}).show();}).show();
        }));
    }
    private void addCandidate(GeoPoint point,String title){try{if(candidates.length()>=20){status.setText("一次最多比较20个地点，可先删除已有候选");return;}candidates.put(new JSONObject().put("id","map-"+System.currentTimeMillis()).put("name",title).put("latitude",point.latitude).put("longitude",point.longitude).put("coordinateSystem","GCJ02").put("source",MapProviders.name(provider)+"地图选点"));status.setText("已添加"+title+" · "+relative(point));}catch(Exception ignored){}}
    private void updateMarkers(){if(map==null)return;ArrayList<MapAdapter.SearchItem> items=new ArrayList<>();for(int i=0;i<candidates.length();i++){JSONObject item=candidates.optJSONObject(i);if(item!=null)items.add(new MapAdapter.SearchItem(new GeoPoint(item.optDouble("latitude"),item.optDouble("longitude")),item.optString("name"),""));}map.markers(pivot,items);if(overlay!=null)overlay.invalidate();}
    private void showCandidates(){if(candidates.length()==0){status.setText("尚未添加候选地点，可先搜索地址或点击地图");return;}String[] names=new String[candidates.length()];for(int i=0;i<names.length;i++)names[i]=candidates.optJSONObject(i).optString("name");new AlertDialog.Builder(this).setTitle("候选地点 · 点击查看").setItems(names,(d,w)->{JSONObject item=candidates.optJSONObject(w);GeoPoint point=new GeoPoint(item.optDouble("latitude"),item.optDouble("longitude"));if(map!=null)map.move(new MapAdapter.Camera(point,16,0),true);new AlertDialog.Builder(this).setTitle(item.optString("name")).setMessage(relative(point)).setNegativeButton("关闭",null).setPositiveButton("移除",(dialog,index)->{candidates.remove(w);updateMarkers();publish();}).show();}).show();}
    private String relative(GeoPoint target){if(pivot==null)return "请先设置立极点";float[] results=new float[3];Location.distanceBetween(pivot.latitude,pivot.longitude,target.latitude,target.longitude,results);float angle=(results[1]+360)%360;String[] names={"北","东北","东","东南","南","西南","西","西北"};return "相对立极点："+names[Math.round(angle/45)%8]+"，约"+Math.round(results[0])+"米，方位角"+Math.round(angle)+"°";}
    private void locate(){if(map==null)return;if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED&&checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},45);return;}locations=(LocationManager)getSystemService(LOCATION_SERVICE);try{Location cached=null;for(String provider:locations.getProviders(true)){Location found=locations.getLastKnownLocation(provider);if(found!=null&&(cached==null||found.getTime()>cached.getTime()))cached=found;}if(cached!=null)onLocationChanged(cached);if(locations.isProviderEnabled(LocationManager.GPS_PROVIDER))locations.requestSingleUpdate(LocationManager.GPS_PROVIDER,this,getMainLooper());else if(locations.isProviderEnabled(LocationManager.NETWORK_PROVIDER))locations.requestSingleUpdate(LocationManager.NETWORK_PROVIDER,this,getMainLooper());else status.setText("手机定位未开启，可继续搜索或手动选点");}catch(SecurityException error){status.setText("定位未获授权，可继续搜索和手动选点");}}
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){super.onRequestPermissionsResult(code,permissions,results);if(code==45){boolean allowed=false;for(int value:results)allowed|=value==PackageManager.PERMISSION_GRANTED;if(allowed)locate();else status.setText("定位未获授权，可继续搜索和手动选点");}}
    @Override public void onLocationChanged(Location location){if(map==null)return;if(MainActivity.current!=null)MainActivity.current.updateLocation(location);GeoPoint position=map.fromWgs84(new GeoPoint(location.getLatitude(),location.getLongitude()));map.move(new MapAdapter.Camera(position,16,0),true);status.setText("已定位；点击地图设置立极点。定位不会改写起局地点。");}
    @Override public void onStatusChanged(String provider,int status,Bundle extras){}
    @Override public void onProviderEnabled(String provider){}
    @Override public void onProviderDisabled(String provider){}
    private void publish(){try{
        // Opening a provider without a Key must not clear already saved points.
        JSONArray saved=pointsLoaded?candidates:input.optJSONArray("candidates");if(saved==null)saved=new JSONArray();
        JSONObject state=new JSONObject().put("candidates",saved).put("source",input.optString("source","local")).put("open",!isFinishing()).put("refreshRequested",refreshRequested).put("provider",provider);
        if(pointsLoaded)input.put("candidates",candidates);
        if(pivot!=null){JSONObject point=new JSONObject().put("latitude",pivot.latitude).put("longitude",pivot.longitude).put("coordinateSystem","GCJ02").put("name","立极点");state.put("pivot",point);input.put("pivot",point);}
        else if(!pointsLoaded&&input.optJSONObject("pivot")!=null)state.put("pivot",input.getJSONObject("pivot"));
        if(map!=null)state.put("bearing",map.camera().bearing);
        if(MainActivity.current!=null)MainActivity.current.mapChanged(state);
    }catch(Exception ignored){}}
    void updateSnapshot(JSONObject next){
        if(isFinishing()||isDestroyed())return;
        final long version=++generation;
        decoder.execute(()->{
            try{
                MapPlate decoded=MapPlate.decode(next);
                runOnUiThread(()->{
                    if(version!=generation||isFinishing()||isDestroyed()){decoded.release();return;}
                    try{
                        JSONObject current=new JSONObject(input,new String[]{"provider","place","pivot","candidates"});
                        java.util.Iterator<String> keys=decoded.metadata.keys();
                        while(keys.hasNext()){String key=keys.next();current.put(key,decoded.metadata.get(key));}
                        MapPlate old=plate;plate=decoded;input=current;
                        updateReference();overlay.invalidate();
                        if(old!=null)old.release();
                    }catch(Exception failure){
                        if(plate!=decoded)decoded.release();
                        status.setText("盘面更新未完成，请重新载入");
                    }
                });
            }catch(Exception failure){
                runOnUiThread(()->{if(version==generation&&!isDestroyed()&&!isFinishing())
                    status.setText(plate==null?"盘面未能加载，请重新打开地图":"更新未完成，继续显示上次的盘面和时间");});
            }
        });
    }
    private void updateReference(){if(reference!=null){if(plate==null){reference.setText("正在读取盘面…");return;}String time=input.optString("chartTime","");try{time=java.time.Instant.parse(time).atZone(java.time.ZoneId.of(input.optString("timeZone","Asia/Shanghai"))).format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));}catch(Exception ignored){}reference.setText((input.optString("source").equals("ai")?"AI 解读":"机械分析")+" · 参考盘："+time+"\n图面保留该次分析；跨时辰可点“更新盘面”");}}
    @Override protected void onResume(){super.onResume();if(map!=null)map.resume();}
    @Override protected void onPause(){if(map!=null)map.pause();if(locations!=null)locations.removeUpdates(this);super.onPause();}
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);if(map!=null){Bundle providerState=new Bundle();map.save(providerState);state.putBundle("providerState",providerState);}}
    @Override public Object onRetainNonConfigurationInstance(){return new SavedMap(input,plate);}
    @Override protected void onDestroy(){
        generation++;decoder.shutdownNow();
        publish();if(current==this)current=null;
        if(plate!=null&&!isChangingConfigurations())plate.release();
        plate=null;
        if(map!=null)map.destroy();super.onDestroy();
    }
    private final class CompassOverlay extends View {
        private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
        private final RectF bounds=new RectF();
        float alpha=.7f,radiusFraction=.42f;
        CompassOverlay(){super(MapActivity.this);}
        @Override protected void onDraw(Canvas canvas){super.onDraw(canvas);if(map==null||pivot==null)return;Point center=map.project(pivot);float radius=Math.min(getWidth(),getHeight())*radiusFraction;float rotation=-map.camera().bearing;canvas.save();canvas.translate(center.x,center.y);canvas.rotate(rotation);bounds.set(-radius,-radius,radius,radius);
            JSONArray best=input.optJSONArray("bestDirections");if(best!=null){paint.setColor(Color.argb((int)(alpha*60),231,184,64));for(int i=0;i<best.length();i++){float angle=palaceAngle(best.optInt(i));if(Float.isFinite(angle))canvas.drawArc(bounds,angle-22.5f,45,true,paint);}}
            if(plate!=null){canvas.save();canvas.rotate((float)input.optDouble("northOffsetDeg",180));paint.setAlpha((int)(alpha*255));canvas.drawBitmap(plate.image,null,bounds,paint);canvas.restore();}
            else {paint.setColor(Color.argb((int)(alpha*200),34,82,69));paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(2);canvas.drawOval(bounds,paint);for(int i=0;i<8;i++){double angle=Math.toRadians(-112.5+i*45);canvas.drawLine(0,0,(float)(radius*Math.cos(angle)),(float)(radius*Math.sin(angle)),paint);}paint.setStyle(Paint.Style.FILL);paint.setTextSize(radius*.09f);paint.setTextAlign(Paint.Align.CENTER);String[] directions={"北","东北","东","东南","南","西南","西","西北"};for(int i=0;i<8;i++){double angle=Math.toRadians(-90+i*45);canvas.save();canvas.translate((float)(radius*.87*Math.cos(angle)),(float)(radius*.87*Math.sin(angle)));canvas.rotate(-rotation);canvas.drawText(directions[i],0,5,paint);canvas.restore();}}
            paint.setAlpha(255);paint.setColor(Color.rgb(40,73,61));canvas.drawCircle(0,0,4,paint);canvas.restore();
            if(plate!=null)plate.ink.draw(canvas,center.x,center.y,radius*2,rotation+(float)input.optDouble("northOffsetDeg",180),alpha);
        }
        private float palaceAngle(int id){switch(id){case 1:return -90;case 8:return -45;case 3:return 0;case 4:return 45;case 9:return 90;case 2:return 135;case 7:return 180;case 6:return 225;default:return Float.NaN;}}
    }
}
