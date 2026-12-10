package com.qinglan.qimen;

import org.junit.Test;
import static org.junit.Assert.*;
import java.util.*;

public class DirectionFeedbackLoopTest {
    static class Rig implements DirectionFeedbackLoop.Scheduler,DirectionFeedbackLoop.Output {
        long now;boolean visible=true;int ticks;final List<String> chimes=new ArrayList<>();final Map<Runnable,Long> queue=new HashMap<>();
        final DirectionFeedbackLoop loop=new DirectionFeedbackLoop(this,this,()->now,()->visible);
        public void post(Runnable action,long delay){queue.put(action,now+delay);}public void remove(Runnable action){queue.remove(action);}
        public void tick(){ticks++;}public void chime(String tone){chimes.add(tone);}public void stop(){}
        void advance(long duration){long end=now+duration;while(true){Map.Entry<Runnable,Long> entry=queue.entrySet().stream().filter(e->e.getValue()<=end).min(Comparator.comparingLong(Map.Entry::getValue)).orElse(null);if(entry==null)break;now=entry.getValue();Runnable action=entry.getKey();queue.remove(action);action.run();}now=end;}
    }
    @Test public void positiveConfirmsOnlyNewSectorNotPreferenceChanges(){Rig r=new Rig();r.loop.update("gold","north",true,true);r.advance(2000);r.loop.update("gold","north",false,true);assertEquals(1,r.ticks);assertEquals(Arrays.asList("gold"),r.chimes);r.loop.update("gold","east",true,true);assertEquals(2,r.ticks);assertEquals(2,r.chimes.size());}
    @Test public void dangerHasSpacedSoftPairsAndSparseBells(){Rig r=new Rig();r.loop.update("danger","west",true,true);r.advance(4900);assertEquals(9,r.ticks);assertEquals(Arrays.asList("danger"),r.chimes);r.advance(1300);assertEquals(2,r.chimes.size());}
    @Test public void leavingOrBackgroundStopsQueuedFeedback(){Rig r=new Rig();r.loop.update("danger","west",true,true);r.loop.stop();r.advance(20000);assertEquals(1,r.ticks);assertEquals(1,r.chimes.size());assertTrue(r.queue.isEmpty());}
    @Test public void togglesTakeEffectWithoutRestartingWarningLoop(){Rig r=new Rig();r.loop.update("danger","west",true,true);r.loop.update("danger","west",false,false);r.advance(6000);assertEquals(1,r.ticks);assertEquals(1,r.chimes.size());assertTrue(r.queue.isEmpty());}
    @Test public void focusLossIsQuietAndDoesNotBuildQueuedBursts(){Rig r=new Rig();r.loop.update("danger","west",true,true);r.visible=false;r.advance(6000);assertEquals(1,r.ticks);r.visible=true;r.advance(1200);assertEquals(2,r.ticks);assertEquals(2,r.chimes.size());}
}
