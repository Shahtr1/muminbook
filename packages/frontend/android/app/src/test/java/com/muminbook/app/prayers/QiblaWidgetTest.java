package com.muminbook.app.prayers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class QiblaWidgetTest {
    @Test
    public void usesTrueNorthForLocationsInDifferentHemispheres() {
        assertEquals(119, Math.round(QiblaWidget.direction(51.5, -0.1)));
        assertEquals(295, Math.round(QiblaWidget.direction(-6.2088, 106.8456)));
    }

    @Test
    public void doesNotDisplayAnArbitraryDirectionAtTheKaabaOrItsAntipode() {
        assertTrue(Double.isNaN(QiblaWidget.direction(21.4225241, 39.8261818)));
        assertTrue(Double.isNaN(QiblaWidget.direction(-21.4225241, -140.1738182)));
    }
}
