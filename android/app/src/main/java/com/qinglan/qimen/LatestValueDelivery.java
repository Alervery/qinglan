package com.qinglan.qimen;

/** One value in flight and one latest replacement; never replay an old backlog. */
final class LatestValueDelivery<T> {
    private T pending;private boolean inFlight;private long generation;
    void offer(T value){pending=value;}
    T take(){if(inFlight||pending==null)return null;T value=pending;pending=null;inFlight=true;return value;}
    long generation(){return generation;}
    boolean complete(long serial){if(serial!=generation)return false;inFlight=false;return pending!=null;}
    void reset(){generation++;pending=null;inFlight=false;}
}
