package com.qinglan.qimen;

import android.media.AudioAttributes;
import android.media.SoundPool;
import android.os.SystemClock;
import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.content.Context;

/** Foreground feedback follows direction sectors and honours system settings. */
final class DirectionFeedback {
    private final View view;
    private final SoundPool sounds;
    private int bell,warning;
    private boolean bellReady,warningReady,resumed,disposed;
    private int stream;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final DirectionFeedbackLoop loop;
    DirectionFeedback(Context context,View view){
        this.view=view;
        sounds=new SoundPool.Builder().setMaxStreams(1).setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
        sounds.setOnLoadCompleteListener((pool,id,status)->{if(id==bell)bellReady=status==0;if(id==warning)warningReady=status==0;});
        bell=sounds.load(context,R.raw.direction_chime,1);
        warning=sounds.load(context,R.raw.direction_warning,1);
        loop=new DirectionFeedbackLoop(new DirectionFeedbackLoop.Scheduler(){public void post(Runnable action,long delay){handler.postDelayed(action,delay);}public void remove(Runnable action){handler.removeCallbacks(action);}},new DirectionFeedbackLoop.Output(){public void tick(){view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);}public void chime(String tone){playChime(tone);}public void stop(){stopSound();}},SystemClock::elapsedRealtime,()->!disposed&&resumed&&view.hasWindowFocus());
    }
    void resumed(boolean value){resumed=value;if(!value)stop();}
    void play(boolean haptic,boolean sound){updateState("gold","",haptic,sound);}
    void updateState(String tone,String targetId,boolean haptic,boolean sound){
        if(disposed)return;if(!resumed){stop();return;}loop.update(tone,targetId,haptic,sound);
    }
    private void playChime(String tone){if(disposed)return;stopSound();if("danger".equals(tone)){if(warningReady)stream=sounds.play(warning,.37f,.37f,1,0,1f);}else if(bellReady){boolean blue="blue".equals(tone);stream=sounds.play(bell,blue?.30f:.45f,blue?.30f:.45f,1,0,blue?.9f:1f);}}
    private void stopSound(){if(!disposed&&stream!=0)sounds.stop(stream);stream=0;}
    void stop(){loop.stop();}
    void destroy(){if(disposed)return;stop();disposed=true;handler.removeCallbacksAndMessages(null);sounds.release();}
}
