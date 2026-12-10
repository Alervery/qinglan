package com.qinglan.qimen;

import org.junit.Test;
import static org.junit.Assert.*;

public class ScreenPoseTest {
    private float[] pose(double heading,double tilt){
        double h=Math.toRadians(heading),t=Math.toRadians(tilt),s=Math.sin(h),c=Math.cos(h),st=Math.sin(t),ct=Math.cos(t);
        return new float[]{(float)c,(float)(s*ct),(float)(-s*st),(float)-s,(float)(c*ct),(float)(-c*st),0,(float)st,(float)ct};
    }
    @Test public void flatScreenHasNoOutwardDirection(){
        ScreenPose p=ScreenPose.fromRotation(pose(0,0));assertEquals(0,p.tilt,.0001);assertNull(p.heading);
        assertNull(ScreenPose.fromRotation(pose(200,5)).heading);
    }
    @Test public void verticalBackNormalMatchesEveryCardinal(){
        for(double heading:new double[]{0,45,90,135,180,225,270,315,359}){
            ScreenPose p=ScreenPose.fromRotation(pose(heading,90));assertEquals(90,p.tilt,.0001);assertEquals(heading,p.heading,.0001);
        }
    }
    @Test public void tiltDoesNotChangeOutwardHeading(){
        for(double tilt:new double[]{45,65,80,90}){
            ScreenPose p=ScreenPose.fromRotation(pose(12,tilt));assertEquals(tilt,p.tilt,.0001);assertEquals(12,p.heading,.0001);
        }
    }
    @Test public void faceDownIsFlatToo(){assertEquals(0,ScreenPose.fromRotation(pose(0,180)).tilt,.0001);}
    @Test(expected=IllegalArgumentException.class) public void invalidMatrixIsRejected(){ScreenPose.fromRotation(new float[]{1,2});}
}
