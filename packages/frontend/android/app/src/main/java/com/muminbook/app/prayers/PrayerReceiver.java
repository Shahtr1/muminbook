package com.muminbook.app.prayers;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class PrayerReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (PrayerAlarms.FIRE.equals(intent.getAction())) {
            PrayerAlarms.deliver(context, intent);
        } else {
            PrayerAlarms.reconcile(context);
            NextPrayerWidget.refresh(context);
            QiblaWidget.refresh(context);
        }
    }
}
