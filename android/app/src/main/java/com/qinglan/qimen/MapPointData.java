package com.qinglan.qimen;

import org.json.JSONObject;

final class MapPointData {
    interface Converter {MapAdapter.GeoPoint convert(MapAdapter.GeoPoint point);}
    private MapPointData(){}
    static MapAdapter.GeoPoint read(JSONObject value,Converter converter)throws Exception{
        MapAdapter.GeoPoint raw=new MapAdapter.GeoPoint(value.getDouble("latitude"),value.getDouble("longitude"));
        if(!Double.isFinite(raw.latitude)||!Double.isFinite(raw.longitude)||Math.abs(raw.latitude)>90||Math.abs(raw.longitude)>180)throw new IllegalArgumentException("地点坐标无效");
        String system=value.optString("coordinateSystem","WGS84");
        if("GCJ02".equals(system))return raw;
        if(!"WGS84".equals(system))throw new IllegalArgumentException("地点坐标类型不支持");
        return converter.convert(raw);
    }
    static JSONObject normalize(JSONObject value,Converter converter)throws Exception{
        MapAdapter.GeoPoint point=read(value,converter);
        return new JSONObject(value.toString()).put("latitude",point.latitude).put("longitude",point.longitude).put("coordinateSystem","GCJ02");
    }
}
