package com.muminbook.app.files;

import android.Manifest;
import android.app.PendingIntent;
import android.os.Build;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "DownloadNotifications", permissions = {
    @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
})
public final class DownloadNotificationsPlugin extends Plugin {
    @PluginMethod
    public void request(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") == PermissionState.PROMPT) {
            requestPermissionForAlias("notifications", call, "notificationPermission");
        } else {
            call.resolve();
        }
    }

    @PermissionCallback
    private void notificationPermission(PluginCall call) {
        if (call != null) call.resolve();
    }

    @PluginMethod
    public void show(PluginCall call) {
        String key = call.getString("key");
        String title = call.getString("title");
        String message = call.getString("message");
        if (key == null || title == null || message == null) {
            call.reject("A download key, title and status are required");
            return;
        }
        var context = getContext();
        var launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        var open = launch == null ? null : PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE);
        try {
            DownloadNotifications.show(context, key, 0, title, message,
                call.getInt("maximum", 0), call.getInt("progress", 0),
                call.getBoolean("running", false), call.getBoolean("success", false), open, null);
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not show download progress", error);
        }
    }
}
