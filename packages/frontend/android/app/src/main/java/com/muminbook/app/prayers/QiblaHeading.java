package com.muminbook.app.prayers;

import android.hardware.SensorManager;

final class QiblaHeading {
    enum Status { READY, CALIBRATE, HOLD_FLAT, INTERFERENCE }

    record Reading(double degrees, double accuracy, Status status) {
        static Reading unavailable(Status status) {
            return new Reading(Double.NaN, Double.NaN, status);
        }
    }

    private static final double MIN_UP = Math.cos(Math.toRadians(45));
    private static final double MAX_HEADING_ERROR = 25;

    private QiblaHeading() {}

    static Reading read(float[] rotation, double declination, int sensorAccuracy,
                        double headingAccuracy, boolean interference) {
        if (interference) return Reading.unavailable(Status.INTERFERENCE);
        if (sensorAccuracy < SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM || headingAccuracy > MAX_HEADING_ERROR) {
            return Reading.unavailable(Status.CALIBRATE);
        }
        // The screen's normal must point mostly up, even when the tilt is sideways.
        if (!(rotation[8] >= MIN_UP)) return Reading.unavailable(Status.HOLD_FLAT);
        double magneticNorth = Math.toDegrees(Math.atan2(rotation[1], rotation[4]));
        double trueHeading = normalize(magneticNorth + declination);
        return Double.isFinite(trueHeading)
            ? new Reading(trueHeading, headingAccuracy, Status.READY)
            : Reading.unavailable(Status.CALIBRATE);
    }

    static boolean hasInterference(double measured, double expected) {
        // Both values are in microteslas. Allow for local variations in the geomagnetic model.
        return Double.isFinite(measured) && Math.abs(measured - expected) > Math.max(12, expected * 0.3);
    }

    static double smooth(double previous, double heading) {
        if (!Double.isFinite(previous)) return heading;
        double change = relativeAngle(heading, previous);
        // Reduce small sensor jitter without lagging behind a deliberate turn.
        return Math.abs(change) <= 10 ? normalize(previous + 0.4 * change) : heading;
    }

    static double relativeAngle(double bearing, double heading) {
        return normalize(bearing - heading + 180) - 180;
    }

    private static double normalize(double degrees) {
        return ((degrees % 360) + 360) % 360;
    }
}
