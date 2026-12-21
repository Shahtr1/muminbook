package com.muminbook.app.prayers;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.widget.TextView;
import com.muminbook.app.R;

public final class RingingActivity extends Activity {
    private static RingingActivity open;
    private boolean stopping;

    private boolean preview() {
        return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0
            && getIntent().getBooleanExtra("preview", false);
    }

    @Override
    protected void attachBaseContext(Context base) {
        super.attachBaseContext(RingingAppearance.themed(base));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setShowWhenLocked(true);
        setTurnScreenOn(true);
        if (!preview() && !AzanPlaybackService.isRinging()) {
            finish();
            return;
        }
        setContentView(R.layout.activity_ringing);
        String prayer = getIntent().getStringExtra("prayer");
        ((TextView) findViewById(R.id.ringing_title)).setText(PrayerAlarms.notificationTitle(prayer));
        findViewById(R.id.ringing_root).setOnClickListener(view -> stopSound());
        findViewById(R.id.ringing_stop_hint).setOnClickListener(view -> stopSound());
    }

    private void stopSound() {
        if (stopping) return;
        stopping = true;
        if (!preview()) startService(new Intent(this, AzanPlaybackService.class).setAction(AzanPlaybackService.STOP));
        finish();
    }

    @Override
    public void onBackPressed() {
        stopSound();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (!preview() && !AzanPlaybackService.isRinging()) {
            finish();
            return;
        }
        open = this;
    }

    @Override
    protected void onStop() {
        if (open == this) open = null;
        super.onStop();
    }

    static void closeIfOpen() {
        if (open != null) open.finish();
    }
}
