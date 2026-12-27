package com.muminbook.app.prayers;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MuminbookQiblaCompass")
public class QiblaCompassPlugin extends Plugin {
    private QiblaHeadingSensor headings;
    private boolean requested;

    @Override
    public void load() {
        headings = new QiblaHeadingSensor(getContext(),
            () -> getActivity().getWindowManager().getDefaultDisplay().getRotation(), 80, this::sendHeading);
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
            requested = headings.start(latitude, longitude);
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
        headings.pause();
    }

    @Override
    protected void handleOnResume() {
        if (requested) headings.resume();
    }

    private void sendHeading(QiblaHeading.Reading reading) {
        if (!requested) return;
        var result = new JSObject();
        switch (reading.status()) {
            case INTERFERENCE -> result.put("interference", true);
            case CALIBRATE -> result.put("calibrate", true);
            case HOLD_FLAT -> result.put("level", true);
            case READY -> {
                result.put("degrees", reading.degrees());
                if (Double.isFinite(reading.accuracy())) result.put("accuracy", reading.accuracy());
            }
        }
        notifyListeners("heading", result);
    }
}
