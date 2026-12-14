package com.qinglan.qimen;

import org.json.JSONObject;
import java.util.ArrayList;
import org.junit.Test;
import static org.junit.Assert.*;

public class ModelCompletionTest {
    @Test public void verifiesStopsWithOrWithoutStreaming()throws Exception{
        JSONObject envelope=new JSONObject(),length=new JSONObject().put("finish_reason","length"),max=new JSONObject().put("stop_reason","max_tokens");
        ModelCompletion.check(envelope,null,null);
        assertThrows(IllegalStateException.class,()->ModelCompletion.check(envelope,length,null));
        assertThrows(IllegalStateException.class,()->ModelCompletion.check(max,null,null));
        assertThrows(IllegalStateException.class,()->ModelCompletion.check(envelope,null,max));
        assertThrows(IllegalStateException.class,()->ModelCompletion.check(new JSONObject().put("status","incomplete"),null,null));
    }
    @Test public void deliversAllStreamTextBeforeFinalReplyAndNeverCombinesThinkingAndAnswer()throws Exception{
        ArrayList<JSONObject> out=new ArrayList<>();long[] now={0};
        ProgressBatch batch=new ProgressBatch(out::add,()->now[0]);
        for(String word:new String[]{"甲","乙","丙"})batch.accept(new JSONObject().put("text",word).put("type","reasoning"));
        batch.accept(new JSONObject().put("text","答").put("type","text"));
        batch.accept(new JSONObject().put("text","案").put("type","text"));batch.flush();
        assertEquals(4,out.size());assertEquals("甲",out.get(0).getString("text"));
        assertEquals("乙丙",out.get(1).getString("text"));assertEquals("reasoning",out.get(1).getString("type"));
        assertEquals("答",out.get(2).getString("text"));assertEquals("案",out.get(3).getString("text"));
    }
}
