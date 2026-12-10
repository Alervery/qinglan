package com.qinglan.qimen;

/** Rotate a glyph's position with the plate; its ink keeps screen angle zero. */
final class MapGlyphProjection {
    static void center(float x,float y,float extent,float diameter,double cos,double sin,float[] out){
        float dx=(x/extent-.5f)*diameter,dy=(y/extent-.5f)*diameter;
        out[0]=(float)(dx*cos-dy*sin);out[1]=(float)(dx*sin+dy*cos);
    }
}
