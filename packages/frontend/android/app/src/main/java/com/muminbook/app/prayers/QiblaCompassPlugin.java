package com.muminbook.app.prayers;

import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.Surface;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MuminbookQiblaCompass")
public class QiblaCompassPlugin extends Plugin implements SensorEventListener {
    private final float[] rotation = new float[9];
    private final float[] screenRotation = new float[9];
    private final float[] angles = new float[3];
    private SensorManager manager;
    private Sensor sensor;
    private float declination;
    private long lastUpdate;
    private boolean requested;

    @Override
    public void load() {
        manager = getContext().getSystemService(SensorManager.class);
        if (manager != null) sensor = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
    }

    @PluginMethod
    public void start(PluginCall call) {
        Double latitude = call.getDouble("latitude");
        Double longitude = call.getDouble("longitude");
        if (latitude == null || longitude == null || !Double.isFinite(latitude)
            || !Double.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            call.reject("A valid compass location is required.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            declination = new GeomagneticField(latitude.floatValue(), longitude.floatValue(), 0,
                System.currentTimeMillis()).getDeclination();
            requested = sensor != null && manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
            call.resolve(new JSObject().put("available", requested));
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            requested = false;
            handleOnPause();
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        if (manager != null) manager.unregisterListener(this);
    }

    @Override
    protected void handleOnResume() {
        if (requested) manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        long now = SystemClock.elapsedRealtime();
        if (!requested || now - lastUpdate < 80) return;
        lastUpdate = now;
        if (event.accuracy < SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM) {
            notifyListeners("heading", new JSObject().put("calibrate", true));
            return;
        }
        SensorManager.getRotationMatrixFromVector(rotation, event.values);
        int display = getActivity().getWindowManager().getDefaultDisplay().getRotation();
        int x = SensorManager.AXIS_X;
        int y = SensorManager.AXIS_Y;
        switch (display) {
            case Surface.ROTATION_90: x = SensorManager.AXIS_Y; y = SensorManager.AXIS_MINUS_X; break;
            case Surface.ROTATION_180: x = SensorManager.AXIS_MINUS_X; y = SensorManager.AXIS_MINUS_Y; break;
            case Surface.ROTATION_270: x = SensorManager.AXIS_MINUS_Y; y = SensorManager.AXIS_X; break;
            default: break;
        }
        SensorManager.remapCoordinateSystem(rotation, x, y, screenRotation);
        SensorManager.getOrientation(screenRotation, angles);
        double trueHeading = (Math.toDegrees(angles[0]) + declination + 360) % 360;
        double pitch = Math.abs(Math.toDegrees(angles[1]));
        notifyListeners("heading", pitch > 55
            ? new JSObject().put("level", true)
            : new JSObject().put("degrees", trueHeading));
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
