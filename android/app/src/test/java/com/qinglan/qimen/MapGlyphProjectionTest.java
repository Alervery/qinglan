package com.qinglan.qimen;
import org.junit.Test;
import static org.junit.Assert.*;

public class MapGlyphProjectionTest {
    @Test public void southUpPlatePlacesItsNorthAtScreenNorth(){
        // The source board has north at its bottom. The map's north offset is 180°.
        float[] p=new float[2];MapGlyphProjection.center(800,1600,1600,400,-1,0,p);
        assertArrayEquals(new float[]{0,-200},p,.001f);
    }
    @Test public void turningMapMovesTheWordCenterButDoesNotRequireRotatingItsInk(){
        float[] p=new float[2];
        // Map bearing 90°, plate offset 180°: total rotation 90°.
        MapGlyphProjection.center(800,1600,1600,400,0,1,p);assertArrayEquals(new float[]{-200,0},p,.001f);
        MapGlyphProjection.center(1600,800,1600,400,0,1,p);assertArrayEquals(new float[]{0,200},p,.001f);
    }
    @Test public void pivotAndScalingRemainIndependentOfMapRotation(){
        float[] p=new float[2];MapGlyphProjection.center(800,800,1600,800,0,-1,p);assertArrayEquals(new float[]{0,0},p,.001f);
        MapGlyphProjection.center(0,800,1600,800,1,0,p);assertArrayEquals(new float[]{-400,0},p,.001f);
    }
}
