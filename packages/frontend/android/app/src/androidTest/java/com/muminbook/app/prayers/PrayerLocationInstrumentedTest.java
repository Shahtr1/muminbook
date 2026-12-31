package com.muminbook.app.prayers;

import static com.muminbook.app.WebViewBridgeTestSupport.awaitValue;
import static com.muminbook.app.WebViewBridgeTestSupport.evaluate;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.Manifest;
import android.app.UiAutomation;
import android.location.Location;
import android.location.LocationManager;
import android.location.provider.ProviderProperties;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.filters.SdkSuppress;
import androidx.test.platform.app.InstrumentationRegistry;
import com.muminbook.app.MainActivity;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
@SdkSuppress(minSdkVersion = 31)
public class PrayerLocationInstrumentedTest {
    @Test
    public void savesAPrayerLocationFromApproximateGpsWhenNetworkProvidersAreUnavailable() throws Exception {
        assumeTrue("Uses mock system providers on an emulator",
            "ranchu".equals(Build.HARDWARE) || "goldfish".equals(Build.HARDWARE));
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        var context = instrumentation.getTargetContext();
        var automation = instrumentation.getUiAutomation();
        var manager = context.getSystemService(LocationManager.class);
        var packageName = context.getPackageName();
        automation.grantRuntimePermission(packageName, Manifest.permission.ACCESS_COARSE_LOCATION);
        shell(automation, "appops set " + packageName + " android:mock_location allow");
        List<String> mocks = new ArrayList<>();
        try {
            var properties = new ProviderProperties.Builder()
                .setAccuracy(ProviderProperties.ACCURACY_FINE)
                .setPowerUsage(ProviderProperties.POWER_USAGE_HIGH)
                .build();
            for (String provider : List.of(LocationManager.NETWORK_PROVIDER, LocationManager.FUSED_PROVIDER, LocationManager.GPS_PROVIDER)) {
                manager.addTestProvider(provider, properties);
                mocks.add(provider);
                manager.setTestProviderEnabled(provider, LocationManager.GPS_PROVIDER.equals(provider));
            }
            try (var app = ActivityScenario.launch(MainActivity.class)) {
                awaitValue(app, "typeof window.Capacitor?.nativePromise === 'function'", "false");
                evaluate(app, """
                    window.prayerLocationTestResult = null;
                    (async () => {
                        const call = (method, args) =>
                            window.Capacitor.nativePromise('MuminbookPrayers', method, args);
                        const previous = (await call('getState', {})).settings;
                        try {
                            const position = await window.Capacitor.nativePromise('PrayerLocation', 'locate', { maximumAge: 0 });
                            await call('saveSettings', { settings: { ...previous, location: { ...position, label: 'Device location', zone: '' } } });
                            return (await call('getState', {})).settings.location;
                        } finally {
                            await call('saveSettings', { settings: previous });
                        }
                    })().then(
                        location => window.prayerLocationTestResult = location,
                        error => window.prayerLocationTestResult = { error: String(error.message ?? error) }
                    );
                    """);
                var result = awaitMockGpsResult(app, manager);
                assertTrue(result.optString("error"), !result.has("error"));
                assertEquals("Device location", result.getString("label"));
                // Android intentionally adds noise when only coarse access is granted.
                assertEquals(48.85, result.getDouble("latitude"), 0.15);
                assertEquals(2.35, result.getDouble("longitude"), 0.15);
            }
        } finally {
            try {
                for (String provider : mocks) manager.removeTestProvider(provider);
            } finally {
                shell(automation, "appops set " + packageName + " android:mock_location default");
            }
        }
    }

    private static JSONObject awaitMockGpsResult(ActivityScenario<MainActivity> app, LocationManager manager) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 35_000;
        while (SystemClock.elapsedRealtime() < deadline) {
            // The JavaScript bridge registers its native listener asynchronously.
            // Keep supplying fresh fixes while the zero-cache request is pending.
            var location = new Location(LocationManager.GPS_PROVIDER);
            location.setLatitude(48.85);
            location.setLongitude(2.35);
            location.setAccuracy(10);
            location.setTime(System.currentTimeMillis());
            location.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
            manager.setTestProviderLocation(LocationManager.GPS_PROVIDER, location);
            String result = evaluate(app, "window.prayerLocationTestResult");
            if (result != null && !"null".equals(result)) return new JSONObject(result);
            SystemClock.sleep(250);
        }
        throw new AssertionError("Prayer location request did not finish after receiving repeated mock GPS fixes");
    }

    private static void shell(UiAutomation automation, String command) throws IOException {
        try (var output = new ParcelFileDescriptor.AutoCloseInputStream(automation.executeShellCommand(command))) {
            byte[] buffer = new byte[256];
            while (output.read(buffer) != -1) {
                // Draining the output waits for the shell command to complete.
            }
        }
    }
}
