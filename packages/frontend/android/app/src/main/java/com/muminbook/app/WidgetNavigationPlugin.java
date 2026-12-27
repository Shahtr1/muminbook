package com.muminbook.app;

import android.content.Context;
import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetNavigation")
public final class WidgetNavigationPlugin extends Plugin {
    public static final String OPEN_SADA = "com.muminbook.app.widget.SADA";
    public static final String OPEN_SADA_WIDGET = "com.muminbook.app.widget.SADA_WIDGET";
    public static final String OPEN_PRAYERS = "com.muminbook.app.widget.PRAYERS";
    public static final String OPEN_QIBLA = "com.muminbook.app.widget.QIBLA";
    private boolean launchConsumed;

    public static Intent open(Context context, String action) {
        return new Intent(context, MainActivity.class)
            .setAction(action)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    private static String takeDestination(Intent intent) {
        if (intent == null || intent.getAction() == null) return null;
        String destination = switch (intent.getAction()) {
            case OPEN_SADA -> "sada";
            case OPEN_SADA_WIDGET -> "sada-widget";
            case OPEN_PRAYERS -> "prayers";
            case OPEN_QIBLA -> "qibla";
            default -> null;
        };
        if (destination != null) intent.setAction(Intent.ACTION_MAIN);
        return destination;
    }

    @PluginMethod
    public void getLaunchDestination(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            var destination = takeDestination(getActivity().getIntent());
            launchConsumed = true;
            call.resolve(new JSObject().put("destination", destination));
        });
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        // Capacitor forwards the original launch intent during bridge creation.
        if (!launchConsumed && intent == getActivity().getIntent()) return;
        var destination = takeDestination(intent);
        if (destination != null) notifyListeners("open", new JSObject().put("destination", destination), true);
    }
}
