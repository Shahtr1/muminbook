package com.muminbook.app.prayers;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.TextView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.muminbook.app.R;

public final class RingingActivity extends ComponentActivity {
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
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        if (!preview() && !AzanPlaybackService.isRinging()) {
            finish();
            return;
        }
        setContentView(R.layout.activity_ringing);
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView())
            .setAppearanceLightNavigationBars(!dark);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                stopSound();
            }
        });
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
