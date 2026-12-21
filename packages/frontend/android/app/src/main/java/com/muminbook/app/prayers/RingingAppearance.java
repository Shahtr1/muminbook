package com.muminbook.app.prayers;

import android.content.Context;
import android.content.res.Configuration;

final class RingingAppearance {
    private static final String PREFERENCES = "ringing-appearance";
    private static final String MODE = "mode";

    private RingingAppearance() {}

    static void save(Context context, String mode) {
        if (!"light".equals(mode) && !"dark".equals(mode) && !"system".equals(mode)) {
            throw new IllegalArgumentException("Invalid appearance");
        }
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit().putString(MODE, mode).apply();
    }

    static Context themed(Context context) {
        String mode = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getString(MODE, null);
        if (mode == null || "system".equals(mode)) return context;
        Configuration configuration = new Configuration(context.getResources().getConfiguration());
        configuration.uiMode = (configuration.uiMode & ~Configuration.UI_MODE_NIGHT_MASK)
            | ("dark".equals(mode) ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
        return context.createConfigurationContext(configuration);
    }
}
