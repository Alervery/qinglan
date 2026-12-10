package com.qinglan.qimen;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Point;
import android.os.Bundle;
import android.view.View;
import com.baidu.mapapi.CoordType;
import com.baidu.mapapi.SDKInitializer;
import com.baidu.mapapi.map.BaiduMap;
import com.baidu.mapapi.map.MapView;
import com.baidu.mapapi.map.MapPoi;
import com.baidu.mapapi.map.MapStatus;
import com.baidu.mapapi.map.MapStatusUpdateFactory;
import com.baidu.mapapi.map.BitmapDescriptor;
import com.baidu.mapapi.map.BitmapDescriptorFactory;
import com.baidu.mapapi.map.MarkerOptions;
import com.baidu.mapapi.model.LatLng;
import com.baidu.mapapi.search.core.PoiInfo;
import com.baidu.mapapi.search.core.SearchResult;
import com.baidu.mapapi.search.poi.*;
import com.baidu.mapapi.utils.CoordinateConverter;
import java.util.ArrayList;
import java.util.List;

final class BaiduMapAdapter implements MapAdapter {
    private final MapView view;private final BaiduMap map;
    private final BitmapDescriptor pivotIcon,candidateIcon;
    private final ArrayList<com.baidu.mapapi.map.Overlay> markers=new ArrayList<>();
    private final ArrayList<PoiSearch> searches=new ArrayList<>();private boolean destroyed;
    BaiduMapAdapter(Activity activity,String key,Bundle state,Listener listener){
        // This constructor is called only after this provider's explicit consent.
        SDKInitializer.setAgreePrivacy(activity.getApplicationContext(),true);
        SDKInitializer.setApiKey(key);SDKInitializer.setCoordType(CoordType.GCJ02);
        SDKInitializer.initialize(activity.getApplicationContext());
        view=new MapView(activity);if(state!=null)view.onCreate(activity,state);map=view.getMap();
        view.showZoomControls(true);map.getUiSettings().setOverlookingGesturesEnabled(false);map.getUiSettings().setRotateGesturesEnabled(true);
        map.setOnMapClickListener(new BaiduMap.OnMapClickListener(){public void onMapClick(LatLng p){listener.clicked(point(p));}public void onMapPoiClick(MapPoi poi){listener.clicked(point(poi.getPosition()));}});
        map.setOnMapStatusChangeListener(new BaiduMap.OnMapStatusChangeListener(){public void onMapStatusChangeStart(MapStatus s){}public void onMapStatusChangeStart(MapStatus s,int reason){}public void onMapStatusChange(MapStatus s){listener.cameraChanged();}public void onMapStatusChangeFinish(MapStatus s){listener.cameraChanged();}});
        map.setOnMapLoadedCallback(listener::loaded);
        pivotIcon=icon(Color.rgb(49,94,66));candidateIcon=icon(Color.rgb(48,117,180));
    }
    private static BitmapDescriptor icon(int color){Bitmap b=Bitmap.createBitmap(38,38,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(Color.WHITE);c.drawCircle(19,19,17,p);p.setColor(color);c.drawCircle(19,19,13,p);BitmapDescriptor result=BitmapDescriptorFactory.fromBitmap(b);b.recycle();return result;}
    private static GeoPoint point(LatLng p){return new GeoPoint(p.latitude,p.longitude);}
    private static LatLng nativePoint(GeoPoint p){return new LatLng(p.latitude,p.longitude);}
    public View view(){return view;}
    public Camera camera(){MapStatus c=map.getMapStatus();return new Camera(point(c.target),c.zoom,c.rotate);}
    public void move(Camera c,boolean animate){com.baidu.mapapi.map.MapStatusUpdate update=MapStatusUpdateFactory.newMapStatus(new MapStatus.Builder().target(nativePoint(c.center)).zoom(c.zoom).rotate(c.bearing).overlook(0).build());if(animate)map.animateMapStatus(update);else map.setMapStatus(update);}
    public Point project(GeoPoint p){return map.getProjection().toScreenLocation(nativePoint(p));}
    public GeoPoint fromWgs84(GeoPoint p){
        // The public GPS converter returns BD09, independently of the global
        // map coordinate setting. Its BD09LL branch converts that result to GCJ02.
        LatLng bd=new CoordinateConverter().from(CoordinateConverter.CoordType.GPS).coord(nativePoint(p)).convert();
        return point(new CoordinateConverter().from(CoordinateConverter.CoordType.BD09LL).coord(bd).convert());
    }
    public void markers(GeoPoint pivot,List<SearchItem> candidates){for(com.baidu.mapapi.map.Overlay m:markers)m.remove();markers.clear();if(pivot!=null)markers.add(map.addOverlay(new MarkerOptions().position(nativePoint(pivot)).icon(pivotIcon).anchor(.5f,.5f).title("立极点")));for(SearchItem item:candidates)markers.add(map.addOverlay(new MarkerOptions().position(nativePoint(item.point)).icon(candidateIcon).anchor(.5f,.5f).title(item.title)));}
    public void search(String query,SearchCallback callback){
        PoiSearch search=PoiSearch.newInstance();searches.add(search);
        search.setOnGetPoiSearchResultListener(new OnGetPoiSearchResultListener(){
            public void onGetPoiResult(PoiResult result){if(destroyed)return;ArrayList<SearchItem> items=new ArrayList<>();if(result!=null&&result.error==SearchResult.ERRORNO.NO_ERROR&&result.getAllPoi()!=null)for(PoiInfo p:result.getAllPoi())if(p.getLocation()!=null)items.add(new SearchItem(point(p.getLocation()),p.getName(),String.valueOf(p.getCity())+String.valueOf(p.getAddress())));String error=result==null?"百度搜索未返回结果":result.error==SearchResult.ERRORNO.NO_ERROR?null:"百度搜索未完成（"+result.error+"），可补充城市名称后重试";searches.remove(search);search.destroy();callback.complete(items,error);}
            public void onGetPoiDetailResult(PoiDetailResult result){}public void onGetPoiDetailResult(PoiDetailSearchResult result){}public void onGetPoiIndoorResult(PoiIndoorResult result){}
        });
        if(!search.searchInCity(new PoiCitySearchOption().city("全国").cityLimit(false).keyword(query).pageCapacity(15).scope(1))){searches.remove(search);search.destroy();callback.complete(new ArrayList<>(),"百度搜索未能启动，请检查地图配置");}
    }
    public void satellite(boolean enabled){map.setMapType(enabled?BaiduMap.MAP_TYPE_SATELLITE:BaiduMap.MAP_TYPE_NORMAL);}
    public void resume(){view.onResume();}public void pause(){view.onPause();}public void save(Bundle state){view.onSaveInstanceState(state);}
    public void destroy(){destroyed=true;for(PoiSearch search:searches)search.destroy();searches.clear();map.setOnMapClickListener(null);map.setOnMapStatusChangeListener(null);map.setOnMapLoadedCallback(null);view.onDestroy();pivotIcon.recycle();candidateIcon.recycle();}
}
