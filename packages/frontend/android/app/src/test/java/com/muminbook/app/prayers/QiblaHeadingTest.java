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
    private static final long SECOND = 1_000_000_000L;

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
    }

    @Test
    public void ignoresASingleSpikeAndStaleMagnetometerSamples() {
        var monitor = new QiblaHeading.MagneticFieldMonitor();
        monitor.observe(80, 45, SECOND);
        assertFalse(monitor.interferesWithHeading(SECOND + 800_000_000L, SENSOR_STATUS_ACCURACY_LOW, 40));
        monitor.observe(80, 45, SECOND + 800_000_000L);
        assertTrue(monitor.interferesWithHeading(SECOND + 900_000_000L, SENSOR_STATUS_ACCURACY_HIGH, 5));
        assertFalse(monitor.interferesWithHeading(3 * SECOND, SENSOR_STATUS_ACCURACY_LOW, 40));
        monitor.observe(80, 45, 3 * SECOND);
        assertFalse(monitor.interferesWithHeading(3 * SECOND, SENSOR_STATUS_ACCURACY_LOW, 40));
    }

    @Test
    public void keepsUsableHeadingsDuringModerateDeviationsAndResumesAfterRecovery() {
        var monitor = new QiblaHeading.MagneticFieldMonitor();
        monitor.observe(62, 45, SECOND);
        var next = SECOND + 750_000_000L;
        monitor.observe(62, 45, next);
        assertFalse(monitor.interferesWithHeading(next, SENSOR_STATUS_ACCURACY_HIGH, 5));
        assertTrue(monitor.interferesWithHeading(next, SENSOR_STATUS_ACCURACY_LOW, 40));
        assertTrue(monitor.interferesWithHeading(next, SENSOR_STATUS_ACCURACY_HIGH, 40));

        monitor.observe(80, 45, 2 * SECOND);
        assertFalse(monitor.interferesWithHeading(2 * SECOND, SENSOR_STATUS_ACCURACY_HIGH, 5));
        next = 2 * SECOND + 750_000_000L;
        monitor.observe(80, 45, next);
        assertTrue(monitor.interferesWithHeading(next, SENSOR_STATUS_ACCURACY_HIGH, 5));

        monitor.observe(45, 45, 3 * SECOND);
        assertFalse(monitor.interferesWithHeading(3 * SECOND, SENSOR_STATUS_ACCURACY_HIGH, 5));
        monitor.observe(80, 45, 4 * SECOND);
        monitor.reset();
        assertFalse(monitor.interferesWithHeading(4 * SECOND, SENSOR_STATUS_ACCURACY_LOW, 40));
    }

    @Test
    public void smoothsSmallChangesAcrossNorthWithoutDelayingLargeTurns() {
        assertEquals(359.8, QiblaHeading.smooth(359, 1), 0.01);
        assertEquals(90, QiblaHeading.smooth(5, 90), 0.01);
        assertTrue(Double.isNaN(QiblaHeading.smooth(5, Double.NaN)));
    }
}
