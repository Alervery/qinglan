package com.qinglan.qimen;

final class AppRefreshPolicy {
    static float target(float[] rates){float best=0;for(float rate:rates)if(rate>=30&&rate<=60.5f&&rate>best)best=rate;return best>0?best:60;}
}
