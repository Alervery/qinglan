package com.qinglan.qimen;
import org.junit.Test;
import static org.junit.Assert.*;

public class MobilePowerBudgetTest {
    @Test public void quietCompassUsesTenHeartbeatsInsteadOfFiftyMessages(){
        HeadingEmissionGate gate=new HeadingEmissionGate();int count=0;
        for(int i=0;i<50;i++)if(gate.shouldSend(i*20000000L,20d,30d,10d,3))count++;
        assertEquals(10,count);
    }
    @Test public void movementAndValidityChangesAreDeliveredWithOriginalPrecision(){
        HeadingEmissionGate gate=new HeadingEmissionGate();assertTrue(gate.shouldSend(0,359.98,null,0,1));
        assertTrue(gate.shouldSend(20000000L,.2,20.123456,65,3));assertTrue(gate.shouldSend(40000000L,.2,null,65,3));
        gate.reset();assertTrue(gate.shouldSend(40000001L,.2,null,65,3));
    }
    @Test public void crossingNorthWithTinyNoiseDoesNotCreateAPhantomFullTurn(){
        HeadingEmissionGate gate=new HeadingEmissionGate();assertTrue(gate.shouldSend(0,359.98,359.98,1,3));
        assertFalse(gate.shouldSend(20000000L,.02,.02,1,3));assertTrue(gate.shouldSend(100000000L,.02,.02,1,3));
    }
    @Test public void slowWebViewReceivesTheLatestPendingPose(){
        LatestValueDelivery<Integer> queue=new LatestValueDelivery<>();queue.offer(1);assertEquals(Integer.valueOf(1),queue.take());
        queue.offer(2);queue.offer(3);assertNull(queue.take());assertTrue(queue.complete(queue.generation()));assertEquals(Integer.valueOf(3),queue.take());assertFalse(queue.complete(queue.generation()));
    }
    @Test public void oldWebViewCallbacksCannotReleaseANewGeneration(){
        LatestValueDelivery<Integer> queue=new LatestValueDelivery<>();queue.offer(1);queue.take();long old=queue.generation();queue.reset();queue.offer(2);assertEquals(Integer.valueOf(2),queue.take());assertFalse(queue.complete(old));assertNull(queue.take());
    }
    @Test public void normalAppTargetsSixtyInsteadOfForcingTheHighestPanelRate(){
        assertEquals(60,AppRefreshPolicy.target(new float[]{30,60,90,120}),.01);
        assertEquals(59.94,AppRefreshPolicy.target(new float[]{59.94f,120}),.01);
        assertEquals(60,AppRefreshPolicy.target(new float[]{90,120}),.01);
    }
}
