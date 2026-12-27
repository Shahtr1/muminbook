package com.muminbook.app.prayers;

import static android.hardware.SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
import static android.hardware.SensorManager.SENSOR_STATUS_ACCURACY_LOW;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class QiblaHeadingTest {
    private static final float[] NORTH = {1, 0, 0, 0, 1, 0, 0, 0, 1};
    private static final float[] EAST = {0, 1, 0, -1, 0, 0, 0, 0, 1};

    @Test
    public void convertsMagneticToTrueNorthAndWrapsAcrossZero() {
        assertEquals(356, QiblaHeading.read(NORTH, -4, SENSOR_STATUS_ACCURACY_HIGH, 5, false).degrees(), 0.01);
        assertEquals(94, QiblaHeading.read(EAST, 4, SENSOR_STATUS_ACCURACY_HIGH, Double.NaN, false).degrees(), 0.01);
        assertEquals(10, QiblaHeading.relativeAngle(5, 355), 0.01);
        assertEquals(-10, QiblaHeading.relativeAngle(355, 5), 0.01);
    }

    @Test
    public void hidesHeadingWhenTiltedSidewaysOrFaceDown() {
        float[] sideways = {0, 0, 1, 0, 1, 0, -1, 0, 0};
        float[] faceDown = {1, 0, 0, 0, -1, 0, 0, 0, -1};
        for (float[] rotation : new float[][]{sideways, faceDown}) {
            var reading = QiblaHeading.read(rotation, 0, SENSOR_STATUS_ACCURACY_HIGH, 5, false);
            assertEquals(QiblaHeading.Status.HOLD_FLAT, reading.status());
            assertTrue(Double.isNaN(reading.degrees()));
        }
    }

    @Test
    public void withholdsGuidanceForLowAccuracyOrUnusualMagneticFields() {
        assertEquals(QiblaHeading.Status.CALIBRATE,
            QiblaHeading.read(NORTH, 0, SENSOR_STATUS_ACCURACY_LOW, 5, false).status());
        assertEquals(QiblaHeading.Status.CALIBRATE,
            QiblaHeading.read(NORTH, 0, SENSOR_STATUS_ACCURACY_HIGH, 45, false).status());
        assertEquals(QiblaHeading.Status.INTERFERENCE,
            QiblaHeading.read(NORTH, 0, SENSOR_STATUS_ACCURACY_HIGH, 5, true).status());
        assertTrue(QiblaHeading.hasInterference(80, 45));
        assertFalse(QiblaHeading.hasInterference(47, 45));
        assertFalse(QiblaHeading.hasInterference(Double.NaN, 45));
    }

    @Test
    public void smoothsSmallChangesAcrossNorthWithoutDelayingLargeTurns() {
        assertEquals(359.8, QiblaHeading.smooth(359, 1), 0.01);
        assertEquals(90, QiblaHeading.smooth(5, 90), 0.01);
        assertTrue(Double.isNaN(QiblaHeading.smooth(5, Double.NaN)));
    }
}
