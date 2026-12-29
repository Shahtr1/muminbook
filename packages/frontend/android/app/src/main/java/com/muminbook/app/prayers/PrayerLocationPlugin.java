package com.muminbook.app.prayers;

import android.Manifest;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "PrayerLocation")
public class PrayerLocationPlugin extends Plugin {
    private static final long NETWORK_TIMEOUT_MS = 15_000;
    private static final long GPS_TIMEOUT_MS = 30_000;
    private final Handler main = new Handler(Looper.getMainLooper());

    @PluginMethod
    public void locate(PluginCall call) {
        main.post(() -> findLocation(call));
    }

    private void findLocation(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_COARSE_LOCATION)
            != PackageManager.PERMISSION_GRANTED) {
            call.reject("Location access was denied.");
            return;
        }
        LocationManager manager = getContext().getSystemService(LocationManager.class);
        if (manager == null || !LocationManagerCompat.isLocationEnabled(manager)) {
            call.reject("Location is turned off.");
            return;
        }

        List<String> enabled = manager.getProviders(true);
        List<String> providers = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && enabled.contains(LocationManager.FUSED_PROVIDER)) {
            providers.add(LocationManager.FUSED_PROVIDER);
        }
        if (enabled.contains(LocationManager.NETWORK_PROVIDER)) providers.add(LocationManager.NETWORK_PROVIDER);
        // Android applies the caller's approximate-location permission to GPS fixes too.
        boolean gpsEnabled = enabled.contains(LocationManager.GPS_PROVIDER);
        if (gpsEnabled) providers.add(LocationManager.GPS_PROVIDER);

        long now = SystemClock.elapsedRealtimeNanos();
        long maxAge = TimeUnit.MILLISECONDS.toNanos(Math.max(0, Math.min(300_000, call.getInt("maximumAge", 0))));
        List<String> cachedProviders = new ArrayList<>(providers);
        if (enabled.contains(LocationManager.PASSIVE_PROVIDER)) cachedProviders.add(LocationManager.PASSIVE_PROVIDER);
        Location cached = null;
        for (String provider : cachedProviders) {
            try {
                Location last = manager.getLastKnownLocation(provider);
                if (last != null && now - last.getElapsedRealtimeNanos() <= maxAge
                    && (cached == null || last.getElapsedRealtimeNanos() > cached.getElapsedRealtimeNanos())) {
                    cached = last;
                }
            } catch (IllegalArgumentException | SecurityException ignored) {
                // A provider or permission can change while the request is being set up.
            }
        }
        if (cached != null) {
            resolve(call, cached);
            return;
        }

        var signals = new ArrayList<CancellationSignal>();
        Runnable timeout = () -> {
            signals.forEach(CancellationSignal::cancel);
            call.reject("Could not find your current location.");
        };
        var executor = ContextCompat.getMainExecutor(getContext());
        for (String provider : providers) {
            var signal = new CancellationSignal();
            try {
                LocationManagerCompat.getCurrentLocation(manager, provider, signal, executor, location -> {
                    signals.remove(signal);
                    if (signal.isCanceled()) return;
                    if (location != null) {
                        main.removeCallbacks(timeout);
                        signals.forEach(CancellationSignal::cancel);
                        resolve(call, location);
                    } else if (signals.isEmpty()) {
                        main.removeCallbacks(timeout);
                        call.reject("Could not find your current location.");
                    }
                });
                signals.add(signal);
            } catch (IllegalArgumentException | SecurityException ignored) {
                // Try the other available provider.
            }
        }
        if (signals.isEmpty()) timeout.run();
        else main.postDelayed(timeout, gpsEnabled ? GPS_TIMEOUT_MS : NETWORK_TIMEOUT_MS);
    }

    private void resolve(PluginCall call, Location location) {
        JSObject result = new JSObject();
        result.put("latitude", location.getLatitude());
        result.put("longitude", location.getLongitude());
        call.resolve(result);
    }
}
