package com.muminbook.app.prayers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.hardware.SensorManager;
import android.view.Surface;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class QiblaHeadingInstrumentedTest {
    @Test
    public void tracksTheTopOfTheDisplayThroughEveryAndroidScreenRotation() {
        var rotations = new int[]{Surface.ROTATION_0, Surface.ROTATION_90, Surface.ROTATION_180, Surface.ROTATION_270};
        var north = new float[9];
        SensorManager.getRotationMatrixFromVector(north, new float[]{0, 0, 0, 1});
        var screen = new float[9];
        for (int index = 0; index < rotations.length; index++) {
            assertTrue(QiblaHeadingSensor.remapForDisplay(north, rotations[index], screen));
            var reading = QiblaHeading.read(screen, 4, SensorManager.SENSOR_STATUS_ACCURACY_HIGH, 6, false);
            assertEquals(QiblaHeading.Status.READY, reading.status());
            assertEquals(index * 90 + 4, reading.degrees(), 0.001);
        }
    }
}
