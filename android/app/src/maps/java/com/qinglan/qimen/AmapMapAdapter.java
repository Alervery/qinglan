package com.qinglan.qimen;

import android.app.Activity;
import android.graphics.Point;
import android.os.Bundle;
import android.view.View;
import com.amap.api.maps.AMap;
import com.amap.api.maps.MapView;
import com.amap.api.maps.MapsInitializer;
import com.amap.api.maps.CameraUpdateFactory;
import com.amap.api.maps.model.CameraPosition;
import com.amap.api.maps.model.LatLng;
import com.amap.api.maps.model.Marker;
import com.amap.api.maps.model.MarkerOptions;
import com.amap.api.services.core.LatLonPoint;
import com.amap.api.services.core.PoiItem;
import com.amap.api.services.core.ServiceSettings;
import com.amap.api.services.poisearch.PoiResult;
import com.amap.api.services.poisearch.PoiSearch;
import java.util.ArrayList;
import java.util.List;

final class AmapMapAdapter implements MapAdapter {
    private final Activity activity; private final MapView view; private final AMap map;
    private final ArrayList<Marker> markers=new ArrayList<>(); private boolean destroyed;
    AmapMapAdapter(Activity activity,String key,Bundle state,Listener listener)throws Exception{
        this.activity=activity;
        MapsInitializer.updatePrivacyShow(activity,true,true);MapsInitializer.updatePrivacyAgree(activity,true);
        ServiceSettings.updatePrivacyShow(activity,true,true);ServiceSettings.updatePrivacyAgree(activity,true);
        MapsInitializer.setApiKey(key);ServiceSettings.getInstance().setApiKey(key);
        view=new MapView(activity);view.onCreate(state);map=view.getMap();
        map.getUiSettings().setTiltGesturesEnabled(false);map.getUiSettings().setZoomControlsEnabled(true);map.getUiSettings().setCompassEnabled(true);
        map.setOnMapClickListener(p->listener.clicked(point(p)));
        map.setOnCameraChangeListener(new AMap.OnCameraChangeListener(){public void onCameraChange(CameraPosition p){listener.cameraChanged();}public void onCameraChangeFinish(CameraPosition p){listener.cameraChanged();}});
        map.setOnMapLoadedListener(listener::loaded);
    }
    private static LatLng nativePoint(GeoPoint p){return new LatLng(p.latitude,p.longitude);}
    private static GeoPoint point(LatLng p){return new GeoPoint(p.latitude,p.longitude);}
    public View view(){return view;}
    public void move(Camera c,boolean animate){com.amap.api.maps.CameraUpdate update=CameraUpdateFactory.newCameraPosition(new CameraPosition(nativePoint(c.center),c.zoom,0,c.bearing));if(animate)map.animateCamera(update);else map.moveCamera(update);}
    public Camera camera(){CameraPosition c=map.getCameraPosition();return new Camera(point(c.target),c.zoom,c.bearing);}
    public Point project(GeoPoint p){return map.getProjection().toScreenLocation(nativePoint(p));}
    public GeoPoint fromWgs84(GeoPoint p){com.amap.api.maps.CoordinateConverter converter=new com.amap.api.maps.CoordinateConverter(activity);converter.from(com.amap.api.maps.CoordinateConverter.CoordType.GPS);converter.coord(nativePoint(p));return point(converter.convert());}
    public void markers(GeoPoint pivot,List<SearchItem> candidates){for(Marker m:markers)m.remove();markers.clear();if(pivot!=null)markers.add(map.addMarker(new MarkerOptions().position(nativePoint(pivot)).title("立极点").snippet("本次比较方向的参考中心")));for(SearchItem item:candidates)markers.add(map.addMarker(new MarkerOptions().position(nativePoint(item.point)).title(item.title)));}
    public void search(String query,SearchCallback callback){try{
        PoiSearch.Query q=new PoiSearch.Query(query,"","");q.setPageSize(15);PoiSearch search=new PoiSearch(activity,q);
        search.setOnPoiSearchListener(new PoiSearch.OnPoiSearchListener(){public void onPoiItemSearched(PoiItem item,int code){}public void onPoiSearched(PoiResult result,int code){if(destroyed)return;ArrayList<SearchItem> items=new ArrayList<>();if(code==1000&&result!=null&&result.getPois()!=null)for(PoiItem item:result.getPois()){LatLonPoint p=item.getLatLonPoint();if(p!=null)items.add(new SearchItem(new GeoPoint(p.getLatitude(),p.getLongitude()),item.getTitle(),item.getCityName()+item.getSnippet()));}callback.complete(items,code==1000?null:"高德搜索未完成（"+code+"）");}});search.searchPOIAsyn();
    }catch(Exception error){callback.complete(new ArrayList<>(),"高德搜索暂不可用，请检查地图配置");}}
    public void satellite(boolean enabled){map.setMapType(enabled?AMap.MAP_TYPE_SATELLITE:AMap.MAP_TYPE_NORMAL);}
    public void resume(){view.onResume();}public void pause(){view.onPause();}public void save(Bundle state){view.onSaveInstanceState(state);}
    public void destroy(){destroyed=true;map.setOnMapClickListener(null);map.setOnCameraChangeListener(null);map.setOnMapLoadedListener(null);view.onDestroy();}
}
