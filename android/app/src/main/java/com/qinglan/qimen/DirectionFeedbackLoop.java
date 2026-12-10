package com.qinglan.qimen;

import java.util.function.BooleanSupplier;
import java.util.function.LongSupplier;

/** Quiet direction confirmation and spaced warning pulses; no background work. */
final class DirectionFeedbackLoop {
    interface Scheduler {void post(Runnable action,long delay);void remove(Runnable action);}
    interface Output {void tick();void chime(String tone);void stop();}
    private final Scheduler scheduler;private final Output output;private final LongSupplier clock;private final BooleanSupplier eligible;
    private String tone="none",target="";private boolean haptic,sound;
    private long lastPositive=-10000,lastWarning=-10000;
    private final Runnable second=this::secondTick,pulse=this::warningPulse;
    DirectionFeedbackLoop(Scheduler scheduler,Output output,LongSupplier clock,BooleanSupplier eligible){this.scheduler=scheduler;this.output=output;this.clock=clock;this.eligible=eligible;}
    void update(String requested,String id,boolean vibration,boolean audio){
        String next="danger".equals(requested)?"danger":"blue".equals(requested)?"blue":"gold".equals(requested)?"gold":"none";
        if("none".equals(next)||!vibration&&!audio){stop();return;}
        String key=id==null?"":id;boolean entered=!tone.equals(next)||!target.equals(key),newDanger=!"danger".equals(tone)&&"danger".equals(next);
        boolean soundEnabled=!sound&&audio;tone=next;target=key;haptic=vibration;sound=audio;
        if(!entered){if(newDanger||soundEnabled&&"danger".equals(tone))lastWarning=-10000;return;}
        scheduler.remove(pulse);scheduler.remove(second);output.stop();
        if("danger".equals(tone)){if(newDanger)lastWarning=-10000;warningPulse();return;}
        long now=clock.getAsLong();if(!eligible.getAsBoolean()||now-lastPositive<500)return;lastPositive=now;
        if(haptic)output.tick();if(sound)output.chime(tone);
    }
    private void secondTick(){if("danger".equals(tone)&&haptic&&eligible.getAsBoolean())output.tick();}
    private void warningPulse(){
        if(!"danger".equals(tone))return;
        if(eligible.getAsBoolean()){
            if(haptic){output.tick();scheduler.post(second,180);}
            long now=clock.getAsLong();if(sound&&now-lastWarning>=5000){lastWarning=now;output.chime("danger");}
        }
        scheduler.post(pulse,1200);
    }
    void stop(){tone="none";target="";haptic=false;sound=false;scheduler.remove(pulse);scheduler.remove(second);output.stop();}
}
