package com.qinglan.qimen;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import org.json.JSONObject;

/** A completely decoded plate and its matching clock. Nothing is drawn until both layers succeed. */
final class MapPlate {
    final Bitmap image;
    final MapCompassInk ink;
    final JSONObject metadata;
    private MapPlate(Bitmap image,MapCompassInk ink,JSONObject metadata){
        this.image=image;this.ink=ink;this.metadata=metadata;
    }
    static MapPlate decode(JSONObject value)throws Exception{
        String url=value.getString("overlayDataUrl");
        if(!url.startsWith("data:image/png;base64,"))throw new IllegalArgumentException("地图盘面格式不正确");
        byte[] bytes=Base64.decode(url.substring(url.indexOf(',')+1),Base64.DEFAULT);
        Bitmap image=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
        if(image==null)throw new IllegalArgumentException("地图盘面无法读取");
        MapCompassInk ink=new MapCompassInk();
        try{
            ink.load(value);
            JSONObject metadata=new JSONObject(value,new String[]{"chartTime","timeZone","chartFingerprint","northOffsetDeg","bestDirections","source"});
            return new MapPlate(image,ink,metadata);
        }catch(Exception error){image.recycle();ink.clear();throw error;}
    }
    void release(){image.recycle();ink.clear();}
}
