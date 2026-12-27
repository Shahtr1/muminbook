package com.muminbook.app.prayers;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.IOException;
import java.util.Collections;
import java.util.Objects;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "MuminbookPrayers", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public final class PrayerPlugin extends Plugin {
    private final ExecutorService imports = Executors.newSingleThreadExecutor();

    @Override
    protected void handleOnResume() {
        PrayerAlarms.reconcile(getContext());
        NextPrayerWidget.refresh(getContext());
    }

    @Override
    protected void handleOnPause() {
        AzanAudio.stopPreview();
    }

    @Override
    protected void handleOnDestroy() {
        imports.shutdown();
    }

    @PluginMethod
    public void getState(PluginCall call) {
        getActivity().runOnUiThread(() -> resolveState(call));
    }

    @PluginMethod
    public void saveSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                JSONObject settings = call.getObject("settings");
                if (settings == null) throw new IllegalArgumentException();
                var store = new PrayerStore(getContext());
                var previous = store.settings();
                var next = PrayerSettings.read(settings);
                store.save(next);
                if (!previous.azanSound().equals(next.azanSound())
                    || !previous.fajrAzanSound().equals(next.fajrAzanSound())
                    || !previous.phoneSound().equals(next.phoneSound())) {
                    AzanAudio.stopPreview();
                }
                PrayerAlarms.reconcile(getContext());
                NextPrayerWidget.refresh(getContext());
                if (!Objects.equals(previous.location(), next.location())) {
                    QiblaWidgetService.stop(getContext());
                    QiblaWidget.refresh(getContext());
                }
                resolveState(call);
            } catch (IOException failure) {
                call.reject(failure.getMessage());
            } catch (JSONException | RuntimeException failure) {
                call.reject("Choose a valid prayer location and settings.");
            }
        });
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) requestPermissionForAlias("notifications", call, "notificationResult");
        else notificationResult(call);
    }

    @PermissionCallback
    private void notificationResult(PluginCall call) {
        PrayerAlarms.reconcile(getContext());
        call.resolve();
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
        call.resolve();
    }

    @PluginMethod
    public void openAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 31) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:" + getContext().getPackageName())));
            } catch (android.content.ActivityNotFoundException failure) {
                call.reject("Open Android settings and look for Alarms & reminders under Special app access.");
                return;
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void importSound(PluginCall call) {
        startActivityForResult(call, new Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*"), "audioSelected");
    }

    @ActivityCallback
    private void audioSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        if (!android.content.ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) {
            call.reject("Choose an audio file through Android's file picker.");
            return;
        }
        var context = getContext().getApplicationContext();
        imports.execute(() -> {
            try {
                new PrayerStore(context).importSound(uri);
                getActivity().runOnUiThread(() -> {
                    try {
                        call.resolve(new JSObject().put("state", state()));
                    } catch (JSONException failure) {
                        call.reject("Audio was saved. Reopen Prayers to refresh the list.");
                    }
                });
            } catch (IOException failure) {
                call.reject(failure.getMessage());
            } catch (JSONException | RuntimeException failure) {
                call.reject("Could not import this audio file.");
            }
        });
    }

    @PluginMethod
    public void deleteSound(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                String id = call.getString("id");
                if (id != null && id.equals(AzanAudio.previewId())) AzanAudio.stopPreview();
                new PrayerStore(getContext()).deleteSound(id);
                PrayerAlarms.reconcile(getContext());
                resolveState(call);
            } catch (IOException | JSONException failure) {
                call.reject("Could not remove this sound.");
            }
        });
    }

    @PluginMethod
    public void previewSound(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                var store = new PrayerStore(getContext());
                String id = call.getString("id");
                if (!store.knownSound(id, store.sounds())) throw new IOException("This sound is unavailable.");
                AzanAudio.play(getContext(), id, false,
                    () -> notifyListeners("previewEnded", new JSObject()),
                    () -> notifyListeners("previewEnded", new JSObject().put("failed", true)));
                call.resolve();
            } catch (IOException | JSONException | RuntimeException failure) {
                call.reject("Could not preview this sound.");
            }
        });
    }

    @PluginMethod
    public void stopPreview(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            AzanAudio.stopPreview();
            call.resolve();
        });
    }

    @PluginMethod
    public void setRingingAppearance(PluginCall call) {
        try {
            RingingAppearance.save(getContext(), call.getString("mode"));
            call.resolve();
        } catch (IllegalArgumentException failure) {
            call.reject("Choose a valid appearance.");
        }
    }

    private void resolveState(PluginCall call) {
        try {
            call.resolve(state());
        } catch (JSONException | RuntimeException failure) {
            call.reject("Could not load prayer settings.");
        }
    }

    private JSObject state() throws JSONException {
        var context = getContext();
        var store = new PrayerStore(context);
        var settings = store.settings();
        var saved = store.sounds();
        JSArray sounds = new JSArray();
        for (PrayerSound builtIn : PrayerSound.values()) {
            if (builtIn == PrayerSound.SILENT) continue;
            sounds.put(sound(builtIn.id, builtIn.label, builtIn.group));
        }
        PhoneTones.available(context).forEach((id, title) -> sounds.put(sound(id, title, "phone")));
        for (var ids = saved.keys(); ids.hasNext();) {
            String id = ids.next();
            if (store.knownSound(id, saved)) sounds.put(sound(id, saved.getString(id), "imported"));
        }
        long now = System.currentTimeMillis();
        JSObject times = new JSObject();
        if (settings.location() != null) {
            for (var entry : PrayerSchedule.times(settings, PrayerSchedule.localDate(settings, now)).entrySet()) {
                times.put(entry.getKey().name(), entry.getValue());
            }
        }
        var next = PrayerSchedule.next(settings, now, PrayerSettings.DAILY, Collections.emptySet());
        return new JSObject().put("settings", settings.json()).put("sounds", sounds).put("times", times)
            .put("nextPrayer", next == null ? JSONObject.NULL : new JSObject().put("name", next.prayer().name()).put("time", next.time()))
            .put("previewingSound", AzanAudio.previewId())
            .put("notificationsAllowed", PrayerAlarms.notificationsAllowed(context))
            .put("exactAlarmsAllowed", PrayerAlarms.exactAllowed(context))
            .put("scheduleAvailable", PrayerAlarms.hasAlarm(context));
    }

    private JSObject sound(String id, String label, String group) {
        return new JSObject().put("id", id).put("label", label).put("group", group);
    }
}
