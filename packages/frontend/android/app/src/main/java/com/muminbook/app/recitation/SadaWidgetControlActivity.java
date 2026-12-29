package com.muminbook.app.recitation;

import android.app.Activity;
import android.os.Bundle;
import com.muminbook.app.WidgetNavigationPlugin;

public final class SadaWidgetControlActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        String action = getIntent().getAction();
        if ("toggle".equals(action) || "previous".equals(action) || "next".equals(action)) {
            if (!RecitationMediaService.widgetControl(this, action)) {
                var state = SadaWidgetPlayback.read(this);
                startActivity(state == null
                    ? WidgetNavigationPlugin.open(this, WidgetNavigationPlugin.OPEN_SADA_WIDGET)
                    : WidgetNavigationPlugin.openSadaControl(this, action,
                        state.getString("sessionId"), state.getString("recordingId")));
            }
        }
        finish();
    }
}
