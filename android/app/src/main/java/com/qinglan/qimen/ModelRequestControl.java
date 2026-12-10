package com.qinglan.qimen;

import java.net.HttpURLConnection;
import java.util.concurrent.CancellationException;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/** A request owns one deadline and connection, including time in the queue. */
final class ModelRequestControl implements AutoCloseable {
    private static final ScheduledExecutorService deadlines=Executors.newSingleThreadScheduledExecutor(r->{Thread t=new Thread(r,"qinglan-model-deadline");t.setDaemon(true);return t;});
    private final ScheduledFuture<?> timer;
    private HttpURLConnection connection;
    private boolean cancelled,timedOut,closed;
    static int timeoutMs(String scope){return 300000;}
    ModelRequestControl(int budgetMs){timer=deadlines.schedule(()->cancel(true),budgetMs,TimeUnit.MILLISECONDS);}
    synchronized void bind(HttpURLConnection value){connection=value;if(cancelled||closed)value.disconnect();check();}
    synchronized void check(){if(timedOut)throw new IllegalStateException("模型等待已超过5分钟，本次解读已停止，请稍后重试");if(cancelled||closed)throw new CancellationException("已取消");}
    boolean cancel(boolean timeout){
        HttpURLConnection active;
        synchronized(this){if(closed||cancelled)return false;cancelled=true;timedOut=timeout;active=connection;}
        if(timer!=null)timer.cancel(false);if(active!=null)active.disconnect();return true;
    }
    public void close(){HttpURLConnection active;synchronized(this){closed=true;active=connection;}if(timer!=null)timer.cancel(false);if(active!=null)active.disconnect();}
}
