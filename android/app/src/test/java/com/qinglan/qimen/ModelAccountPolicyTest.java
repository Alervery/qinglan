package com.qinglan.qimen;

import org.junit.Test;
import static org.junit.Assert.*;

public class ModelAccountPolicyTest {
    @Test public void blankKeyOnlyReusesSameProviderAndCanonicalEndpoint() throws Exception {
        assertTrue(ModelAccountPolicy.canReuseKey("deepseek","https://api.deepseek.com/","deepseek","https://API.DEEPSEEK.COM:443"));
        assertTrue(ModelAccountPolicy.canReuseKey("custom","https://example.com/v1/","custom","https://example.com/v1"));
        assertFalse(ModelAccountPolicy.canReuseKey("deepseek","https://api.deepseek.com","custom","https://api.deepseek.com"));
        assertFalse(ModelAccountPolicy.canReuseKey("custom","https://example.com/v1","custom","https://different.example/v1"));
        assertFalse(ModelAccountPolicy.canReuseKey("custom","https://example.com/v1","custom","https://example.com/v2"));
        assertFalse(ModelAccountPolicy.canReuseKey("custom","https://example.com:8443/v1","custom","https://example.com/v1"));
    }
}
