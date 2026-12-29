package com.muminbook.app;

import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public final class WebViewBridgeTestSupport {
    private WebViewBridgeTestSupport() {}

    public static String awaitValue(ActivityScenario<MainActivity> app, String script, String pending) throws Exception {
        return awaitValue(app, script, pending, 15_000);
    }

    public static String awaitValue(ActivityScenario<MainActivity> app, String script, String pending, long timeoutMs) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + timeoutMs;
        while (SystemClock.elapsedRealtime() < deadline) {
            String value = evaluate(app, script);
            if (value != null && !pending.equals(value) && !"null".equals(value)) return value;
            SystemClock.sleep(100);
        }
        throw new AssertionError("WebView did not return a result for " + script);
    }

    public static String evaluate(ActivityScenario<MainActivity> app, String script) throws Exception {
        var result = new CompletableFuture<String>();
        app.onActivity(activity ->
            activity.getBridge().getWebView().evaluateJavascript(script, result::complete)
        );
        return result.get(5, TimeUnit.SECONDS);
    }
}
