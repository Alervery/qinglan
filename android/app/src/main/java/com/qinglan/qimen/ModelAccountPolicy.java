package com.qinglan.qimen;

import java.net.URI;
import java.util.Locale;

/** An account Key is bound to its selected provider and API endpoint, never just to the UI form. */
final class ModelAccountPolicy {
    static String normalizeEndpoint(String value) throws Exception {
        String base=value.trim();if(base.isEmpty())return "";
        URI uri=URI.create(base);String scheme=uri.getScheme(),host=uri.getHost();
        if(scheme==null||!scheme.equalsIgnoreCase("https")||host==null||uri.getUserInfo()!=null)throw new IllegalArgumentException("模型 API 地址须使用 HTTPS");
        int port=uri.getPort()==443?-1:uri.getPort();String path=uri.getPath()==null?"":uri.getPath().replaceAll("/+$","");
        return new URI(scheme.toLowerCase(Locale.ROOT),null,host.toLowerCase(Locale.ROOT),port,path,uri.getQuery(),null).toString();
    }
    static boolean canReuseKey(String previousProvider,String previousEndpoint,String provider,String endpoint) throws Exception {
        return previousProvider.equals(provider)&&normalizeEndpoint(previousEndpoint).equals(normalizeEndpoint(endpoint));
    }
}
