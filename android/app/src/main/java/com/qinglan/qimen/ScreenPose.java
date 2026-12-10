package com.qinglan.qimen;

/** Direction of the screen's back normal in Android's East/North/Up world frame. */
final class ScreenPose {
    final double tilt;
    final Double heading;
    private ScreenPose(double tilt,Double heading){this.tilt=tilt;this.heading=heading;}
    static ScreenPose fromRotation(float[] matrix){
        if(matrix==null||matrix.length!=9)throw new IllegalArgumentException("Expected a 3x3 rotation matrix");
        double east=-matrix[2],north=-matrix[5],up=matrix[8];
        if(!Double.isFinite(east)||!Double.isFinite(north)||!Double.isFinite(up))throw new IllegalArgumentException("Invalid rotation matrix");
        double tilt=Math.toDegrees(Math.acos(Math.min(1,Math.abs(up))));
        // A nearly flat screen has no useful outward horizontal direction.
        Double heading=Math.hypot(east,north)<.25?null:(Math.toDegrees(Math.atan2(east,north))+360)%360;
        return new ScreenPose(tilt,heading);
    }
}
