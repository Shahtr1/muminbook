package com.muminbook.app.prayers;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;

final class QiblaDotDial {
    private static final int SIZE = 242;
    private static final float CENTER = SIZE / 2f;
    private static final float RIM = 106f;
    private static final int ACCENT = Color.rgb(106, 226, 217);
    private static final int DIM = Color.rgb(153, 160, 169);

    private QiblaDotDial() {}

    static Bitmap render(double bearing, double heading, boolean live) {
        var bitmap = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888);
        var canvas = new Canvas(bitmap);
        var paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean hasHeading = Double.isFinite(heading);
        canvas.save();
        if (hasHeading) canvas.rotate((float)-heading, CENTER, CENTER);
        paint.setColor(DIM);
        for (int mark = 0; mark < 48; mark++) {
            double angle = Math.PI * mark / 24;
            canvas.drawCircle(CENTER + RIM * (float)Math.sin(angle), CENTER - RIM * (float)Math.cos(angle),
                mark % 12 == 0 ? 3.7f : 2.3f, paint);
        }
        paint.setColor(Color.WHITE);
        PrayerDotDisplay.drawLine(canvas, paint, "N", 3, CENTER, CENTER - 79, 24);
        PrayerDotDisplay.drawLine(canvas, paint, "E", 3, CENTER + 79, CENTER, 24);
        PrayerDotDisplay.drawLine(canvas, paint, "S", 3, CENTER, CENTER + 79, 24);
        PrayerDotDisplay.drawLine(canvas, paint, "W", 3, CENTER - 79, CENTER, 24);
        canvas.restore();
        if (hasHeading || (!live && Double.isFinite(bearing))) {
            drawNeedle(canvas, paint, hasHeading ? 0 : bearing);
        }
        if (Double.isFinite(bearing)) {
            drawKaaba(canvas, paint, hasHeading ? QiblaHeading.relativeAngle(bearing, heading) : bearing);
        }
        return bitmap;
    }

    private static void drawNeedle(Canvas canvas, Paint paint, double heading) {
        canvas.save();
        canvas.rotate((float)heading, CENTER, CENTER);
        paint.setColor(DIM);
        for (int dot = 1; dot <= 5; dot++) canvas.drawCircle(CENTER, CENTER + dot * 7, 3, paint);
        paint.setColor(Color.WHITE);
        for (int dot = 0; dot <= 8; dot++) canvas.drawCircle(CENTER, CENTER - dot * 7, 3.4f, paint);
        for (int dot = 1; dot <= 4; dot++) {
            canvas.drawCircle(CENTER - dot * 5, CENTER - 56 + dot * 6, 3.4f, paint);
            canvas.drawCircle(CENTER + dot * 5, CENTER - 56 + dot * 6, 3.4f, paint);
        }
        canvas.restore();
    }

    private static void drawKaaba(Canvas canvas, Paint paint, double bearing) {
        double angle = Math.toRadians(bearing);
        float x = CENTER + RIM * (float)Math.sin(angle);
        float y = CENTER - RIM * (float)Math.cos(angle);
        paint.setColor(Color.rgb(29, 29, 31));
        canvas.drawCircle(x, y, 16, paint);
        paint.setColor(ACCENT);
        var cube = new Path();
        cube.moveTo(x, y - 12);
        cube.lineTo(x + 10, y - 6);
        cube.lineTo(x + 10, y + 6);
        cube.lineTo(x, y + 12);
        cube.lineTo(x - 10, y + 6);
        cube.lineTo(x - 10, y - 6);
        cube.close();
        canvas.drawPath(cube, paint);
        paint.setColor(Color.rgb(29, 29, 31));
        paint.setStrokeWidth(1.5f);
        canvas.drawLine(x - 10, y - 6, x, y, paint);
        canvas.drawLine(x, y, x + 10, y - 6, paint);
        canvas.drawLine(x, y, x, y + 12, paint);
    }
}
