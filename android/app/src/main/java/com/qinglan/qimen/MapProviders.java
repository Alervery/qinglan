package com.qinglan.qimen;

final class MapProviders {
    static final String BAIDU="baidu",AMAP="amap";
    private MapProviders(){}
    static String normalize(String value){return AMAP.equals(value)?AMAP:BAIDU;}
    static String name(String provider){return AMAP.equals(provider)?"高德":"百度";}
    static String keyName(String provider){return AMAP.equals(provider)?"mapKeyAmap":"mapKeyBaidu";}
    static String consentName(String provider){return AMAP.equals(provider)?"mapConsentAmap":"mapConsentBaidu";}
    static String privacy(String provider){return AMAP.equals(provider)?"https://lbs.amap.com/pages/privacy/":"https://lbs.baidu.com/index.php?title=openprivacy";}
    static String key(Vault vault,String provider)throws Exception{
        String value=vault.get(keyName(provider),"");
        if(value.isEmpty()&&AMAP.equals(provider)){
            value=vault.get("mapKey","");
            if(!value.isEmpty())vault.put(keyName(provider),value);
        }
        return value;
    }
    static boolean consent(Vault vault,String provider)throws Exception{
        String value=vault.get(consentName(provider),"");
        if(value.isEmpty()&&AMAP.equals(provider))value=vault.get("mapConsent","false");
        return "true".equals(value);
    }
}
