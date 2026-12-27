package com.muminbook.app.recitation;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

public final class RecitationDownloadCancelReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                RecitationDownloadsPlugin.cancelFromNotification(context);
            } catch (RuntimeException error) {
                Log.w("SadaDownloads", "Could not cancel downloads", error);
            } finally {
                pending.finish();
            }
        }, "sada-download-cancel").start();
    }
}
