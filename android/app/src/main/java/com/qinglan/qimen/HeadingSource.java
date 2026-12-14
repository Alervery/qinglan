package com.qinglan.qimen;

import android.app.Activity;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.GeomagneticField;
import android.location.Location;
import android.view.Surface;
import org.json.JSONObject;

/** Measured north and display animation remain separate; no React state is owned here. */
final class HeadingSource implements SensorEventListener {
    interface Listener { void onHeading(JSONObject state); }
    private final Activity activity;
    private final SensorManager manager;
    private final Listener listener;
    private final float[] gravity=new float[3], magnetic=new float[3], rotation=new float[9], remapped=new float[9], orientation=new float[3];
    private boolean enabled, resumed, hasGravity, hasMagnetic;
    private Sensor vector;
    private final HeadingEmissionGate emission=new HeadingEmissionGate();
    private int accuracy=SensorManager.SENSOR_STATUS_UNRELIABLE;
    private Location location;
    private float declination;
    private long fieldDay=-1;
    HeadingSource(Activity activity, Listener listener) { this.activity=activity; this.listener=listener; manager=(SensorManager)activity.getSystemService(Activity.SENSOR_SERVICE); }
    void enable(boolean value) { enabled=value; sync(); }
    void resumed(boolean value) { resumed=value; sync(); }
    void location(Location value) {
        location=value;
        fieldDay=-1;
    }
    private float magneticOffset(){
        long now=System.currentTimeMillis(),day=now/86400000L;
        if(fieldDay!=day){
            declination=new GeomagneticField((float)location.getLatitude(),(float)location.getLongitude(),(float)location.getAltitude(),now).getDeclination();
            fieldDay=day;
        }
        return declination;
    }
    private void sync() {
        manager.unregisterListener(this); emission.reset();
        if (!enabled || !resumed) return;
        vector=manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (vector!=null) manager.registerListener(this, vector, SensorManager.SENSOR_DELAY_GAME);
        else {
            Sensor accelerometer=manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), field=manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
            if (accelerometer==null || field==null) { emitError("设备没有可用的绝对方向传感器"); return; }
            manager.registerListener(this,accelerometer,SensorManager.SENSOR_DELAY_GAME); manager.registerListener(this,field,SensorManager.SENSOR_DELAY_GAME);
        }
    }
    private void emitError(String message) { try { listener.onHeading(new JSONObject().put("error",message)); } catch(Exception ignored) {} }
    @Override public void onAccuracyChanged(Sensor sensor,int value) { if(sensor.getType()==Sensor.TYPE_MAGNETIC_FIELD || sensor.getType()==Sensor.TYPE_ROTATION_VECTOR) accuracy=value; }
    @Override public void onSensorChanged(SensorEvent event) {
        if(!enabled || !resumed) return;
        if(event.sensor.getType()==Sensor.TYPE_ROTATION_VECTOR || event.sensor.getType()==Sensor.TYPE_MAGNETIC_FIELD) accuracy=event.accuracy;
        if(event.sensor.getType()==Sensor.TYPE_ROTATION_VECTOR) SensorManager.getRotationMatrixFromVector(rotation,event.values);
        else {
            if(event.sensor.getType()==Sensor.TYPE_ACCELEROMETER) { filter(gravity,event.values,hasGravity); hasGravity=true; }
            if(event.sensor.getType()==Sensor.TYPE_MAGNETIC_FIELD) { filter(magnetic,event.values,hasMagnetic); hasMagnetic=true; }
            if(!hasGravity || !hasMagnetic || !SensorManager.getRotationMatrix(rotation,null,gravity,magnetic)) return;
        }
        int display=activity.getWindowManager().getDefaultDisplay().getRotation(); int x=SensorManager.AXIS_X,y=SensorManager.AXIS_Y;
        if(display==Surface.ROTATION_90){x=SensorManager.AXIS_Y;y=SensorManager.AXIS_MINUS_X;}
        else if(display==Surface.ROTATION_180){x=SensorManager.AXIS_MINUS_X;y=SensorManager.AXIS_MINUS_Y;}
        else if(display==Surface.ROTATION_270){x=SensorManager.AXIS_MINUS_Y;y=SensorManager.AXIS_X;}
        SensorManager.remapCoordinateSystem(rotation,x,y,remapped); SensorManager.getOrientation(remapped,orientation);
        double heading=(Math.toDegrees(orientation[0])+360)%360;
        try {
            ScreenPose pose=ScreenPose.fromRotation(remapped);
            if(!emission.shouldSend(event.timestamp,heading,pose.heading,pose.tilt,accuracy))return;
            JSONObject state=new JSONObject().put("magneticHeading",heading).put("accuracy",accuracy).put("timestamp",event.timestamp/1000000d)
                .put("source",vector!=null?"rotation-vector":"accelerometer-magnetometer")
                .put("screenTilt",pose.tilt).put("uprightMagneticHeading",pose.heading==null?JSONObject.NULL:pose.heading);
            if(location!=null) {
                float offset=magneticOffset();
                state.put("trueHeading",(heading+offset+360)%360).put("declination",offset)
                    .put("uprightTrueHeading",pose.heading==null?JSONObject.NULL:(pose.heading+offset+360)%360);
            } else state.put("trueHeading",JSONObject.NULL).put("uprightTrueHeading",JSONObject.NULL);
            listener.onHeading(state);
        } catch(Exception ignored) {}
    }
    private static void filter(float[] out,float[] values,boolean previous) { for(int i=0;i<3;i++) out[i]=previous?out[i]*.7f+values[i]*.3f:values[i]; }
    void destroy() { enabled=false; manager.unregisterListener(this); }
}
