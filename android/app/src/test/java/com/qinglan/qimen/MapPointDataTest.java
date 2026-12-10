package com.qinglan.qimen;

import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;

public class MapPointDataTest {
    @Test public void baiduIsDefaultAndProviderKeysAreIsolated(){
        assertEquals("baidu",MapProviders.normalize(""));assertEquals("baidu",MapProviders.normalize("unknown"));assertEquals("amap",MapProviders.normalize("amap"));
        assertNotEquals(MapProviders.keyName("baidu"),MapProviders.keyName("amap"));
        assertNotEquals(MapProviders.consentName("baidu"),MapProviders.consentName("amap"));
    }
    @Test public void switchingProvidersDoesNotConvertGcjCandidatesAgain()throws Exception{
        JSONObject original=new JSONObject().put("id","candidate-a").put("name","candidate").put("source","saved point").put("coordinateSystem","GCJ02").put("latitude",22.8).put("longitude",108.3);
        JSONObject result=MapPointData.normalize(original,p->{throw new AssertionError("GCJ02 must not be converted again");});
        assertEquals(original.toString(),result.toString());
    }
    @Test public void legacyWgsCandidateIsConvertedOnceWithoutLosingIdentity()throws Exception{
        JSONObject original=new JSONObject().put("id","candidate-a").put("name","candidate").put("source","GPS").put("coordinateSystem","WGS84").put("latitude",22.8).put("longitude",108.3);
        int[] calls={0};JSONObject result=MapPointData.normalize(original,p->{calls[0]++;return new MapAdapter.GeoPoint(p.latitude+.01,p.longitude+.02);});
        assertEquals(1,calls[0]);assertEquals("candidate-a",result.getString("id"));assertEquals("GPS",result.getString("source"));assertEquals("GCJ02",result.getString("coordinateSystem"));
        assertEquals(22.81,result.getDouble("latitude"),1e-9);assertEquals("WGS84",original.getString("coordinateSystem"));
    }
    @Test public void unsupportedAndInvalidCoordinatesAreNotSilentlyTreatedAsGcj()throws Exception{
        JSONObject point=new JSONObject().put("latitude",22.8).put("longitude",108.3).put("coordinateSystem","BD09");
        try{MapPointData.read(point,p->p);fail("unknown coordinate type");}catch(IllegalArgumentException expected){}
        point.put("coordinateSystem","WGS84").put("latitude",91);
        try{MapPointData.read(point,p->p);fail("out of range");}catch(IllegalArgumentException expected){}
    }
}
