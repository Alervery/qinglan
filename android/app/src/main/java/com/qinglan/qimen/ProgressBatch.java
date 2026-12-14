package com.qinglan.qimen;

import java.util.function.Consumer;
import java.util.function.LongSupplier;
import org.json.JSONObject;

/** Keep reasoning and answer text separate. Deliver the first chunk without a delay. */
final class ProgressBatch implements Consumer<JSONObject> {
    private final Consumer<JSONObject> send;
    private final LongSupplier clock;
    private final StringBuilder text=new StringBuilder();
    private String type="";
    private long last;
    private boolean started;
    ProgressBatch(Consumer<JSONObject> send,LongSupplier clock){this.send=send;this.clock=clock;}
    @Override public void accept(JSONObject chunk){
        String next=chunk.optString("type");
        if(!"text".equals(next)&&!"reasoning".equals(next)){flush();send.accept(chunk);return;}
        boolean changed=!type.equals(next);
        if(changed)flush();
        type=next;text.append(chunk.optString("text"));
        if(changed||!started||text.length()>=512||clock.getAsLong()-last>=40)flush();
    }
    void flush(){
        if(text.length()==0)return;
        JSONObject chunk=new JSONObject();
        try{chunk.put("type",type);chunk.put("text",text.toString());}catch(Exception error){throw new IllegalStateException(error);}
        send.accept(chunk);
        started=true;last=clock.getAsLong();text.setLength(0);
    }
}
