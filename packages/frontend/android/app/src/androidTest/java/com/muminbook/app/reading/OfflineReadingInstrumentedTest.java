package com.muminbook.app.reading;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import com.muminbook.app.MainActivity;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflineReadingInstrumentedTest {
    @Test
    public void storesSadaTimingsAndBookPagesThroughTheAndroidBridge() throws Exception {
        try (var app = ActivityScenario.launch(MainActivity.class)) {
            awaitValue(app, "typeof window.Capacitor?.nativePromise === 'function'", "false");
            evaluate(app, """
                window.offlineReadingTestResult = null;
                (async () => {
                    const call = (method, options) =>
                        window.Capacitor.nativePromise('OfflineReading', method, options);
                    const key = 'timings:999999999999999:114:';
                    const anotherKey = 'timings:999999999999999:113:';
                    const bookPrefix = 'book:sahih:integration-test:';
                    const bookKey = bookPrefix + '1';
                    const timings = '[{"ayah":1,"startMs":0,"endMs":1400}]';
                    const page = '[{"uuid":1}]';
                    let result;
                    try {
                        await call('write', { key, data: timings });
                        await call('write', { key: anotherKey, data: '[]' });
                        await call('write', { key: bookKey, data: page });
                        const saved = await call('read', { key });
                        await call('removePrefix', { prefix: key });
                        const removed = await call('read', { key });
                        const sibling = await call('read', { key: anotherKey });
                        const book = await call('read', { key: bookKey });
                        const rejectsObject = await call('write', { key, data: '{}' })
                            .then(() => false, () => true);
                        result = {
                            timings: saved.data,
                            removed: removed.data === undefined,
                            sibling: sibling.data,
                            book: book.data,
                            rejectsObject
                        };
                    } catch (error) {
                        result = { error: String(error.message ?? error) };
                    } finally {
                        await Promise.allSettled([
                            call('removePrefix', { prefix: key }),
                            call('removePrefix', { prefix: anotherKey }),
                            call('removePrefix', { prefix: bookPrefix })
                        ]);
                    }
                    window.offlineReadingTestResult = result;
                })();
                """);
            var result = new JSONObject(awaitValue(app, "window.offlineReadingTestResult ?? null", "null"));
            assertTrue(result.optString("error"), !result.has("error"));
            assertEquals("[{\"ayah\":1,\"startMs\":0,\"endMs\":1400}]", result.getString("timings"));
            assertTrue(result.getBoolean("removed"));
            assertEquals("[]", result.getString("sibling"));
            assertEquals("[{\"uuid\":1}]", result.getString("book"));
            assertTrue(result.getBoolean("rejectsObject"));
        }
    }

    private static String awaitValue(ActivityScenario<MainActivity> app, String script, String pending) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 15_000;
        while (SystemClock.elapsedRealtime() < deadline) {
            String value = evaluate(app, script);
            if (value != null && !pending.equals(value) && !"null".equals(value)) return value;
            SystemClock.sleep(100);
        }
        throw new AssertionError("WebView did not return a result for " + script);
    }

    private static String evaluate(ActivityScenario<MainActivity> app, String script) throws Exception {
        var result = new CompletableFuture<String>();
        app.onActivity(activity ->
            activity.getBridge().getWebView().evaluateJavascript(script, result::complete)
        );
        return result.get(5, TimeUnit.SECONDS);
    }
}
