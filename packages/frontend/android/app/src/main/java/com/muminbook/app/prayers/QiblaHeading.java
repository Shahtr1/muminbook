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
        if (!hasUsableAccuracy(sensorAccuracy, headingAccuracy)) {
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

    private static boolean hasUsableAccuracy(int sensorAccuracy, double headingAccuracy) {
        return sensorAccuracy >= SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM
            && (Double.isNaN(headingAccuracy) || headingAccuracy <= MAX_HEADING_ERROR);
    }

    static final class MagneticFieldMonitor {
        private static final long CONFIRMATION_NANOS = 750_000_000L;
        private static final long STALE_AFTER_NANOS = 1_000_000_000L;

        private long lastSample = -1;
        private long unusualSince = -1;
        private long strongDeviationSince = -1;

        void reset() {
            lastSample = -1;
            unusualSince = -1;
            strongDeviationSince = -1;
        }

        void observe(double measured, double expected, long timestamp) {
            if (timestamp <= lastSample || timestamp - lastSample > STALE_AFTER_NANOS) reset();
            if (!Double.isFinite(measured) || !Double.isFinite(expected) || expected <= 0) {
                reset();
                return;
            }
            lastSample = timestamp;
            double deviation = Math.abs(measured - expected);
            // The model predicts regional field strength in microteslas. A moderate local
            // difference needs corroboration from Android's heading accuracy.
            unusualSince = trackDeviation(deviation > Math.max(12, expected * 0.3), unusualSince, timestamp);
            strongDeviationSince = trackDeviation(deviation > Math.max(25, expected * 0.6), strongDeviationSince, timestamp);
        }

        private static long trackDeviation(boolean unusual, long since, long timestamp) {
            if (!unusual) return -1;
            return since < 0 ? timestamp : since;
        }

        private boolean confirmed(long since) {
            return since >= 0 && lastSample - since >= CONFIRMATION_NANOS;
        }

        boolean interferesWithHeading(long now, int sensorAccuracy, double headingAccuracy) {
            if (lastSample < 0 || now < lastSample || now - lastSample > STALE_AFTER_NANOS) return false;
            return confirmed(strongDeviationSince)
                || (!hasUsableAccuracy(sensorAccuracy, headingAccuracy) && confirmed(unusualSince));
        }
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
