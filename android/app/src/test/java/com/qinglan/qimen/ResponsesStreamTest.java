package com.qinglan.qimen;
import org.junit.Test;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.Assert.*;

public class ResponsesStreamTest {
    private static String event(String json){return "data: "+json+"\r\n\r\n";}
    private static final String COMPLETE=event("{\"type\":\"response.completed\",\"response\":{\"model\":\"gpt-6.1-sol\",\"status\":\"completed\"}}");
    private static JSONObject read(String raw,List<JSONObject> events)throws Exception{return ResponsesStream.read(new ByteArrayInputStream(raw.getBytes(StandardCharsets.UTF_8)),"gpt-6.1-sol",()->{},events::add);}
    @Test public void deliversBeforeCompletion()throws Exception{
        PipedInputStream input=new PipedInputStream();PipedOutputStream output=new PipedOutputStream(input);CountDownLatch partial=new CountDownLatch(1);
        ExecutorService worker=Executors.newSingleThreadExecutor();
        try{
            Future<JSONObject> result=worker.submit(()->ResponsesStream.read(input,"gpt-6.1-sol",()->{},e->partial.countDown()));
            output.write(event("{\"type\":\"response.output_text.delta\",\"delta\":\"先核实\"}").getBytes(StandardCharsets.UTF_8));output.flush();
            assertTrue(partial.await(2,TimeUnit.SECONDS));assertFalse(result.isDone());
            output.write(COMPLETE.getBytes(StandardCharsets.UTF_8));output.flush();
            assertEquals("先核实",result.get(2,TimeUnit.SECONDS).getString("text"));
        }finally{output.close();input.close();worker.shutdownNow();}
    }
    @Test public void readsSplitUtf8AndMultilineData()throws Exception{
        String raw="event: response.output_text.delta\r\ndata: {\"type\":\"response.output_text.delta\",\r\ndata: \"delta\":\"中文\"}\r\n\r\n"+COMPLETE;
        InputStream input=new FilterInputStream(new ByteArrayInputStream(raw.getBytes(StandardCharsets.UTF_8))){public int read(byte[] b,int off,int len)throws IOException{return super.read(b,off,Math.min(1,len));}};
        assertEquals("中文",ResponsesStream.read(input,"gpt-6.1-sol",()->{},e->{}).getString("text"));
    }
    @Test public void summariesAndCompletionDoNotDuplicateText()throws Exception{
        List<JSONObject> events=new ArrayList<>();JSONObject result=read(event("{\"type\":\"response.reasoning_summary_text.delta\",\"delta\":\"依据\"}")+event("{\"type\":\"response.output_text.delta\",\"delta\":\"正文\"}")+COMPLETE,events);
        assertEquals("正文",result.getString("text"));assertEquals(2,events.size());assertEquals("reasoning",events.get(0).getString("type"));
    }
    @Test public void rejectsBrokenFailedAndIncomplete()throws Exception{
        for(String ending:new String[]{"data: [DONE]\n\n",event("{\"type\":\"response.failed\"}"),event("{\"type\":\"response.incomplete\"}")}){
            try{read(event("{\"type\":\"response.output_text.delta\",\"delta\":\"半截\"}")+ending,new ArrayList<>());fail();}catch(IllegalStateException expected){}
        }
    }
    @Test public void respectsCancellation()throws Exception{
        try{ResponsesStream.read(new ByteArrayInputStream(COMPLETE.getBytes(StandardCharsets.UTF_8)),"test",()->{throw new CancellationException("cancelled");},e->{});fail();}catch(CancellationException expected){}
    }
    @Test public void acceptsCompleteJsonButRejectsIncompleteJson()throws Exception{
        JSONObject data=new JSONObject("{\"status\":\"completed\",\"output\":[{\"content\":[{\"type\":\"output_text\",\"text\":\"完整正文\"}]}]}");
        ResponsesStream.checkComplete(data);assertEquals("完整正文",ResponsesStream.outputText(data));
        data.put("status","incomplete");try{ResponsesStream.checkComplete(data);fail();}catch(IllegalStateException expected){}
    }
}
