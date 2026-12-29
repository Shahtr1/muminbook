package com.muminbook.app;

import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.UUID;

@CapacitorPlugin(name = "WidgetNavigation")
public final class WidgetNavigationPlugin extends Plugin {
    public static final String OPEN_SADA = "com.muminbook.app.widget.SADA";
    public static final String OPEN_SADA_WIDGET = "com.muminbook.app.widget.SADA_WIDGET";
    public static final String OPEN_PRAYERS = "com.muminbook.app.widget.PRAYERS";
    public static final String OPEN_QIBLA = "com.muminbook.app.widget.QIBLA";
    private static final String CONTROL_TOKEN = "sadaWidgetControlToken";
    private static LaunchControl pendingControl;
    private boolean launchConsumed;

    private record LaunchControl(String token, String action, String session, String recording, long expiresAt) {}

    public static Intent open(Context context, String action) {
        return new Intent(context, MainActivity.class)
            .setAction(action)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    public static Intent openSadaControl(Context context, String action, String session, String recording) {
        // Only the non-exported widget control activity can stage a command.
        String token = UUID.randomUUID().toString();
        pendingControl = new LaunchControl(token, action, session, recording, SystemClock.elapsedRealtime() + 60_000);
        return open(context, OPEN_SADA_WIDGET).putExtra(CONTROL_TOKEN, token);
    }

    static JSObject takeDestination(Intent intent) {
        if (intent == null || intent.getAction() == null) return null;
        String destination = switch (intent.getAction()) {
            case OPEN_SADA -> "sada";
            case OPEN_SADA_WIDGET -> "sada-widget";
            case OPEN_PRAYERS -> "prayers";
            case OPEN_QIBLA -> "qibla";
            default -> null;
        };
        if (destination == null) return null;
        intent.setAction(Intent.ACTION_MAIN);
        var result = new JSObject().put("destination", destination);
        if ("sada-widget".equals(destination)) {
            var command = pendingControl;
            String token = intent.getStringExtra(CONTROL_TOKEN);
            intent.removeExtra(CONTROL_TOKEN);
            if (command != null && command.token().equals(token)) {
                pendingControl = null;
                if (SystemClock.elapsedRealtime() <= command.expiresAt()) {
                    result.put("control", command.action());
                    result.put("sessionId", command.session());
                    result.put("recordingId", command.recording());
                }
            }
        }
        return result;
    }

    @PluginMethod
    public void getLaunchDestination(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            var destination = takeDestination(getActivity().getIntent());
            launchConsumed = true;
            call.resolve(destination == null ? new JSObject() : destination);
        });
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        // Capacitor forwards the original launch intent during bridge creation.
        if (!launchConsumed && intent == getActivity().getIntent()) return;
        var destination = takeDestination(intent);
        if (destination != null) notifyListeners("open", destination, true);
    }
}
