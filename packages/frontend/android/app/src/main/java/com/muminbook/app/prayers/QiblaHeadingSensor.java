package com.muminbook.app.prayers;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.Surface;
import java.util.function.Consumer;
import java.util.function.IntSupplier;

final class QiblaHeadingSensor implements SensorEventListener {
    private final float[] rotation = new float[9];
    private final float[] screenRotation = new float[9];
    private final SensorManager manager;
    private final Sensor rotationVector;
    private final Sensor geomagneticVector;
    private final Sensor magnetometer;
    private final IntSupplier displayRotation;
    private final long intervalMillis;
    private final Consumer<QiblaHeading.Reading> onHeading;
    private final QiblaHeading.MagneticFieldMonitor fieldMonitor = new QiblaHeading.MagneticFieldMonitor();
    private float declination;
    private double expectedField;
    private double previousHeading;
    private int previousRotation;
    private long lastUpdate;

    QiblaHeadingSensor(Context context, IntSupplier displayRotation, long intervalMillis,
                       Consumer<QiblaHeading.Reading> onHeading) {
        manager = context.getSystemService(SensorManager.class);
        rotationVector = find(Sensor.TYPE_ROTATION_VECTOR);
        geomagneticVector = find(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        magnetometer = find(Sensor.TYPE_MAGNETIC_FIELD);
        this.displayRotation = displayRotation;
        this.intervalMillis = intervalMillis;
        this.onHeading = onHeading;
    }

    boolean start(double latitude, double longitude) {
        var field = new GeomagneticField((float)latitude, (float)longitude, 0, System.currentTimeMillis());
        declination = field.getDeclination();
        expectedField = field.getFieldStrength() / 1000.0;
        return resume();
    }

    boolean resume() {
        pause();
        lastUpdate = 0;
        fieldMonitor.reset();
        previousHeading = Double.NaN;
        previousRotation = -1;
        if (!register(rotationVector) && !register(geomagneticVector)) return false;
        register(magnetometer);
        return true;
    }

    void pause() {
        if (manager != null) manager.unregisterListener(this);
    }

    private Sensor find(int type) {
        return manager == null ? null : manager.getDefaultSensor(type);
    }

    private boolean register(Sensor sensor) {
        return sensor != null && manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.values.length < 3) return;
        if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
            double strength = Math.hypot(Math.hypot(event.values[0], event.values[1]), event.values[2]);
            fieldMonitor.observe(strength, expectedField, event.timestamp);
            return;
        }
        long now = SystemClock.elapsedRealtime();
        if (now - lastUpdate < intervalMillis) return;
        lastUpdate = now;
        SensorManager.getRotationMatrixFromVector(rotation, event.values);
        int currentRotation = displayRotation.getAsInt();
        if (!remapForDisplay(rotation, currentRotation, screenRotation)) return;
        double accuracy = event.values.length >= 5 && event.values[4] > 0
            ? Math.toDegrees(event.values[4]) : Double.NaN;
        var reading = QiblaHeading.read(screenRotation, declination, event.accuracy,
            accuracy, fieldMonitor.interferesWithHeading(SystemClock.elapsedRealtimeNanos(), event.accuracy, accuracy));
        if (currentRotation != previousRotation) {
            previousHeading = Double.NaN;
            previousRotation = currentRotation;
        }
        previousHeading = QiblaHeading.smooth(previousHeading, reading.degrees());
        onHeading.accept(new QiblaHeading.Reading(previousHeading, reading.accuracy(), reading.status()));
    }

    static boolean remapForDisplay(float[] rotation, int displayRotation, float[] screenRotation) {
        int x = SensorManager.AXIS_X;
        int y = SensorManager.AXIS_Y;
        switch (displayRotation) {
            case Surface.ROTATION_90: x = SensorManager.AXIS_Y; y = SensorManager.AXIS_MINUS_X; break;
            case Surface.ROTATION_180: x = SensorManager.AXIS_MINUS_X; y = SensorManager.AXIS_MINUS_Y; break;
            case Surface.ROTATION_270: x = SensorManager.AXIS_MINUS_Y; y = SensorManager.AXIS_X; break;
            default: break;
        }
        return SensorManager.remapCoordinateSystem(rotation, x, y, screenRotation);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
