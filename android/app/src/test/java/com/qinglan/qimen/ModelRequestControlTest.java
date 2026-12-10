package com.qinglan.qimen;

import org.junit.Test;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.CancellationException;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import static org.junit.Assert.*;

public class ModelRequestControlTest {
    static final class Connection extends HttpURLConnection {
        final CountDownLatch disconnected=new CountDownLatch(1);
        Connection()throws Exception{super(new URL("http://example.invalid"));}
        public void disconnect(){disconnected.countDown();}
        public boolean usingProxy(){return false;}
        public void connect(){}
    }
    @Test public void singleAndDayAllowFiveMinutes(){assertEquals(300000,ModelRequestControl.timeoutMs("day"));assertEquals(300000,ModelRequestControl.timeoutMs(""));assertEquals(300000,ModelRequestControl.timeoutMs("other"));}
    @Test public void cancellationBeforeWorkerStartsPreventsConnection()throws Exception{
        try(ModelRequestControl call=new ModelRequestControl(5000)){assertTrue(call.cancel(false));Connection c=new Connection();try{call.bind(c);fail();}catch(CancellationException expected){}assertTrue(c.disconnected.await(1,TimeUnit.SECONDS));}
    }
    @Test public void cancellationClosesActiveConnection()throws Exception{
        try(ModelRequestControl call=new ModelRequestControl(5000)){Connection c=new Connection();call.bind(c);assertTrue(call.cancel(false));assertTrue(c.disconnected.await(1,TimeUnit.SECONDS));try{call.check();fail();}catch(CancellationException expected){}}
    }
    @Test public void deadlineClosesConnectionEvenWithoutNetworkReadProgress()throws Exception{
        try(ModelRequestControl call=new ModelRequestControl(60)){Connection c=new Connection();call.bind(c);assertTrue(c.disconnected.await(2,TimeUnit.SECONDS));try{call.check();fail();}catch(IllegalStateException expected){assertTrue(expected.getMessage().contains("已超过5分钟"));}}
    }
    @Test public void completionRemovesTheDeadlineTask()throws Exception{
        ModelRequestControl call=new ModelRequestControl(60);Connection c=new Connection();call.bind(c);call.close();assertFalse(call.cancel(true));
    }
}
