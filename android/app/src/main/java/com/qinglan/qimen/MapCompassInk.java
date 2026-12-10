package com.qinglan.qimen;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.util.Base64;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Reuses the main compass's semantic word/character atlas, without rotating ink. */
final class MapCompassInk {
    private static final class Glyph {
        final Rect source;final float x,y,width,height,anchorX,anchorY;
        Glyph(JSONObject sprite)throws Exception{
            JSONObject center=sprite.getJSONObject("center");x=(float)center.getDouble("x");y=(float)center.getDouble("y");
            int left=sprite.getInt("x"),top=sprite.getInt("y");source=new Rect(left,top,left+sprite.getInt("width"),top+sprite.getInt("height"));
            width=(float)sprite.getDouble("displayWidth");height=(float)sprite.getDouble("displayHeight");anchorX=(float)sprite.getDouble("anchorX");anchorY=(float)sprite.getDouble("anchorY");
        }
    }
    private Bitmap atlas;private ArrayList<Glyph> glyphs=new ArrayList<>();private float extent=1600;
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
    private final RectF destination=new RectF();private final float[] point=new float[2];
    void load(JSONObject input)throws Exception{
        String data=input.optString("overlayGlyphAtlasDataUrl","");Bitmap next=null;ArrayList<Glyph> items=new ArrayList<>();
        try{
            if(!data.isEmpty()){
                byte[] bytes=Base64.decode(data.substring(data.indexOf(',')+1),Base64.DEFAULT);next=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
                if(next==null)throw new IllegalArgumentException("地图文字图层无法读取");
                JSONArray sprites=input.getJSONArray("overlayGlyphs");for(int i=0;i<sprites.length();i++)items.add(new Glyph(sprites.getJSONObject(i)));
            }
        }catch(Exception error){if(next!=null)next.recycle();throw error;}
        clear();atlas=next;glyphs=items;extent=(float)input.optDouble("overlaySize",1600);
    }
    void draw(Canvas canvas,float centerX,float centerY,float diameter,float angle,float alpha){
        if(atlas==null)return;
        double radians=Math.toRadians(angle),cos=Math.cos(radians),sin=Math.sin(radians);float scale=diameter/extent;paint.setAlpha((int)(alpha*255));
        for(Glyph glyph:glyphs){
            MapGlyphProjection.center(glyph.x,glyph.y,extent,diameter,cos,sin,point);
            float left=centerX+point[0]-glyph.anchorX*scale,top=centerY+point[1]-glyph.anchorY*scale;
            destination.set(left,top,left+glyph.width*scale,top+glyph.height*scale);canvas.drawBitmap(atlas,glyph.source,destination,paint);
        }
    }
    void clear(){if(atlas!=null)atlas.recycle();atlas=null;glyphs.clear();}
}
