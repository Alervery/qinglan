package com.qinglan.qimen;

import android.graphics.Point;
import android.os.Bundle;
import android.view.View;
import java.util.List;

/** The activity owns all saved points. Providers only render and search. */
interface MapAdapter {
    final class GeoPoint {
        final double latitude, longitude;
        GeoPoint(double latitude,double longitude){this.latitude=latitude;this.longitude=longitude;}
    }
    final class Camera {
        final GeoPoint center; final float zoom,bearing;
        Camera(GeoPoint center,float zoom,float bearing){this.center=center;this.zoom=zoom;this.bearing=bearing;}
    }
    final class SearchItem {
        final GeoPoint point; final String title,address;
        SearchItem(GeoPoint point,String title,String address){this.point=point;this.title=title;this.address=address;}
    }
    interface Listener {void clicked(GeoPoint point);void cameraChanged();void loaded();}
    interface SearchCallback {void complete(List<SearchItem> items,String error);}
    View view();
    void move(Camera camera,boolean animate);
    Camera camera();
    Point project(GeoPoint point);
    GeoPoint fromWgs84(GeoPoint point);
    void markers(GeoPoint pivot,List<SearchItem> candidates);
    void search(String query,SearchCallback callback);
    void satellite(boolean satellite);
    void resume();void pause();void save(Bundle state);void destroy();
}
