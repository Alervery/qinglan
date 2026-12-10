package com.qinglan.qimen;

/** Keep raw measurements; quiet phones need a heartbeat, not fifty JS wakeups/s. */
final class HeadingEmissionGate {
    private boolean initialized;private long last;private double flat,tilt;private Double upright;private int accuracy;
    void reset(){initialized=false;}
    private static double distance(double a,double b){return Math.abs(((a-b+540)%360+360)%360-180);}
    boolean shouldSend(long time,double nextFlat,Double nextUpright,double nextTilt,int nextAccuracy){
        boolean changed=!initialized||accuracy!=nextAccuracy||distance(flat,nextFlat)>=.1||Math.abs(tilt-nextTilt)>=.15
            ||(upright==null)!=(nextUpright==null)||(upright!=null&&nextUpright!=null&&distance(upright,nextUpright)>=.1);
        if(initialized&&time-last<16000000L)return false;
        if(!changed&&time-last<100000000L)return false;
        initialized=true;last=time;flat=nextFlat;upright=nextUpright;tilt=nextTilt;accuracy=nextAccuracy;return true;
    }
}
