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
    record Reading(double degrees, boolean calibrate, boolean level) {}

    private final float[] rotation = new float[9];
    private final float[] screenRotation = new float[9];
    private final float[] angles = new float[3];
    private final SensorManager manager;
    private final Sensor sensor;
    private final IntSupplier displayRotation;
    private final long intervalMillis;
    private final Consumer<Reading> onHeading;
    private float declination;
    private long lastUpdate;

    QiblaHeadingSensor(Context context, IntSupplier displayRotation, long intervalMillis,
                       Consumer<Reading> onHeading) {
        manager = context.getSystemService(SensorManager.class);
        sensor = manager == null ? null : manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        this.displayRotation = displayRotation;
        this.intervalMillis = intervalMillis;
        this.onHeading = onHeading;
    }

    boolean start(double latitude, double longitude) {
        declination = new GeomagneticField((float)latitude, (float)longitude, 0, System.currentTimeMillis()).getDeclination();
        return resume();
    }

    boolean resume() {
        lastUpdate = 0;
        return sensor != null && manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    void pause() {
        if (manager != null) manager.unregisterListener(this);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        long now = SystemClock.elapsedRealtime();
        if (now - lastUpdate < intervalMillis) return;
        lastUpdate = now;
        if (event.accuracy < SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM) {
            onHeading.accept(new Reading(Double.NaN, true, false));
            return;
        }
        SensorManager.getRotationMatrixFromVector(rotation, event.values);
        int x = SensorManager.AXIS_X;
        int y = SensorManager.AXIS_Y;
        switch (displayRotation.getAsInt()) {
            case Surface.ROTATION_90: x = SensorManager.AXIS_Y; y = SensorManager.AXIS_MINUS_X; break;
            case Surface.ROTATION_180: x = SensorManager.AXIS_MINUS_X; y = SensorManager.AXIS_MINUS_Y; break;
            case Surface.ROTATION_270: x = SensorManager.AXIS_MINUS_Y; y = SensorManager.AXIS_X; break;
            default: break;
        }
        SensorManager.remapCoordinateSystem(rotation, x, y, screenRotation);
        SensorManager.getOrientation(screenRotation, angles);
        double pitch = Math.abs(Math.toDegrees(angles[1]));
        double heading = (Math.toDegrees(angles[0]) + declination + 360) % 360;
        onHeading.accept(pitch > 55 ? new Reading(Double.NaN, false, true) : new Reading(heading, false, false));
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
