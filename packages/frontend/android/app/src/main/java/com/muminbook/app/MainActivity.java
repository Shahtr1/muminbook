package com.muminbook.app;

import android.os.Bundle;
import android.view.ViewGroup;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.muminbook.app.files.DocumentExportPlugin;
import com.muminbook.app.prayers.PrayerPlugin;
import com.muminbook.app.reading.OfflineReadingPlugin;
import com.muminbook.app.recitation.RecitationMediaPlugin;
import com.muminbook.app.recitation.RecitationDownloadsPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(PrayerPlugin.class);
        registerPlugin(DocumentExportPlugin.class);
        registerPlugin(RecitationMediaPlugin.class);
        registerPlugin(RecitationDownloadsPlugin.class);
        registerPlugin(OfflineReadingPlugin.class);
        super.onCreate(savedInstanceState);
        var webView = getBridge().getWebView();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                // Let Android handle Back at the root of the WebView history.
                setEnabled(false);
                try {
                    getOnBackPressedDispatcher().onBackPressed();
                } finally {
                    setEnabled(true);
                }
            }
        });
        // Size the web viewport itself so existing fixed menus clear system bars and the keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, insets) -> {
            var safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() |
                WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            var layout = (ViewGroup.MarginLayoutParams) view.getLayoutParams();
            if (layout.leftMargin != safe.left || layout.topMargin != safe.top ||
                layout.rightMargin != safe.right || layout.bottomMargin != safe.bottom) {
                layout.setMargins(safe.left, safe.top, safe.right, safe.bottom);
                view.setLayoutParams(layout);
            }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(webView);
    }
}
