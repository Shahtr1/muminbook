package com.muminbook.app.prayers;

import static org.junit.Assert.assertTrue;

import android.content.Intent;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.muminbook.app.R;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class RingingActivityInstrumentedTest {
    @Test
    public void tappingBackgroundStopsTheRingingScreen() {
        var context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        var intent = new Intent(context, RingingActivity.class).putExtra("preview", true).putExtra("prayer", "FAJR");
        try (var scenario = ActivityScenario.launch(intent)) {
            scenario.onActivity(activity -> {
                activity.findViewById(R.id.ringing_root).performClick();
                assertTrue(activity.isFinishing());
            });
        }
    }
}
