package com.muminbook.app.recitation;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RecitationMedia")
public final class RecitationMediaPlugin extends Plugin {
    private final BroadcastReceiver controls = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            var command = new JSObject();
            command.put("id", intent.getIntExtra("id", 0));
            command.put("action", intent.getStringExtra("action"));
            if (intent.hasExtra("position")) {
                command.put("position", intent.getLongExtra("position", 0) / 1000.0);
            }
            notifyListeners("transport", command);
        }
    };

    @Override
    public void load() {
        ContextCompat.registerReceiver(getContext(), controls,
            new IntentFilter(RecitationMediaService.TRANSPORT), ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    @PluginMethod
    public void publish(PluginCall call) {
        var data = call.getObject("state");
        var state = data == null ? null : new Bundle();
        if (state != null) {
            state.putInt("id", data.optInt("id"));
            state.putString("sessionId", data.optString("sessionId"));
            state.putString("recordingId", data.optString("recordingId"));
            state.putString("title", data.optString("title"));
            state.putString("artist", data.optString("artist"));
            state.putString("status", data.optString("status"));
            state.putLong("position", Math.round(data.optDouble("position", 0) * 1000));
            state.putLong("duration", Math.round(data.optDouble("duration", 0) * 1000));
            state.putBoolean("canGoNext", data.optBoolean("canGoNext"));
        }
        getActivity().runOnUiThread(() -> {
            try {
                RecitationMediaService.publish(getContext(), state);
                call.resolve();
            } catch (IllegalStateException | SecurityException error) {
                call.reject("Could not show Android recitation controls", error);
            }
        });
    }

    @PluginMethod
    public void forget(PluginCall call) {
        String session = call.getString("sessionId", "");
        String recording = call.getString("recordingId", "");
        getActivity().runOnUiThread(() -> {
            SadaWidgetPlayback.forget(getContext(), session, recording);
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        getContext().unregisterReceiver(controls);
        RecitationMediaService.publish(getContext(), null);
    }
}
