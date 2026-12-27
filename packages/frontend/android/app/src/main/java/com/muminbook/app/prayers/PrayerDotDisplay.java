package com.muminbook.app.prayers;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import java.util.Locale;

final class PrayerDotDisplay {
    private static final int WIDTH = 480;
    private static final int HEIGHT = 156;
    private static final int COLUMNS = 5;
    private static final int ROWS = 7;

    private PrayerDotDisplay() {}

    static Bitmap render(String name, String value) {
        var bitmap = Bitmap.createBitmap(WIDTH, HEIGHT, Bitmap.Config.ARGB_8888);
        var canvas = new Canvas(bitmap);
        var paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.WHITE);
        if (name.isEmpty()) {
            drawLine(canvas, paint, value, 8f, HEIGHT / 2f);
        } else {
            drawLine(canvas, paint, name, 3.7f, 39f);
            drawLine(canvas, paint, value, 8f, 92f);
        }
        return bitmap;
    }

    private static void drawLine(Canvas canvas, Paint paint, String text, float maxPitch, float centerY) {
        drawLine(canvas, paint, text, maxPitch, WIDTH / 2f, centerY, WIDTH - 56f);
    }

    static Bitmap renderQibla(double bearing, int degrees) {
        var bitmap = Bitmap.createBitmap(WIDTH, HEIGHT, Bitmap.Config.ARGB_8888);
        var canvas = new Canvas(bitmap);
        var paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.WHITE);
        float cx = 112f, cy = 83f, radius = 48f;
        drawLine(canvas, paint, "N", 2.3f, cx, 19f, 32f);
        for (int mark = 0; mark < 24; mark++) {
            double angle = mark * Math.PI / 12;
            canvas.drawCircle(cx + radius * (float)Math.sin(angle), cy - radius * (float)Math.cos(angle),
                mark % 6 == 0 ? 3f : 1.8f, paint);
        }
        canvas.save();
        canvas.rotate((float)bearing, cx, cy);
        for (int step = -2; step <= 3; step++) {
            canvas.drawCircle(cx, cy - step * 7, 2.8f, paint);
        }
        for (int step = 1; step <= 2; step++) {
            canvas.drawCircle(cx - step * 5, cy - 21 + step * 5, 2.8f, paint);
            canvas.drawCircle(cx + step * 5, cy - 21 + step * 5, 2.8f, paint);
        }
        canvas.drawCircle(cx, cy - radius, 5f, paint);
        canvas.restore();
        drawLine(canvas, paint, "Qibla", 3.7f, 310f, 36f, 280f);
        drawLine(canvas, paint, degrees + "°", 7.7f, 310f, 79f, 280f);
        drawLine(canvas, paint, "True N", 2.9f, 310f, 124f, 280f);
        return bitmap;
    }

    private static void drawLine(Canvas canvas, Paint paint, String text, float maxPitch,
                                 float centerX, float centerY, float maxWidth) {
        String line = text.toUpperCase(Locale.ROOT);
        int columns = line.length() * (COLUMNS + 1) - 1;
        float pitch = Math.min(maxPitch, maxWidth / columns);
        float x = centerX - (columns - 1) * pitch / 2;
        float y = centerY - (ROWS - 1) * pitch / 2;
        for (int index = 0; index < line.length(); index++) {
            var rows = glyph(line.charAt(index));
            for (int row = 0; row < ROWS; row++) {
                for (int col = 0; col < COLUMNS; col++) {
                    if ((rows[row] & (1 << (COLUMNS - 1 - col))) != 0) {
                        canvas.drawCircle(x + col * pitch, y + row * pitch, pitch * .38f, paint);
                    }
                }
            }
            x += (COLUMNS + 1) * pitch;
        }
    }

    // Each row is a five-bit mask, read from the leftmost dot.
    private static int[] glyph(char letter) {
        return switch (letter) {
            case '0' -> new int[] { 14, 17, 17, 17, 17, 17, 14 };
            case '1' -> new int[] { 4, 12, 4, 4, 4, 4, 14 };
            case '2' -> new int[] { 14, 17, 1, 2, 4, 8, 31 };
            case '3' -> new int[] { 30, 1, 1, 14, 1, 1, 30 };
            case '4' -> new int[] { 2, 6, 10, 18, 31, 2, 2 };
            case '5' -> new int[] { 31, 16, 16, 30, 1, 1, 30 };
            case '6' -> new int[] { 14, 16, 16, 30, 17, 17, 14 };
            case '7' -> new int[] { 31, 1, 2, 4, 8, 8, 8 };
            case '8' -> new int[] { 14, 17, 17, 14, 17, 17, 14 };
            case '9' -> new int[] { 14, 17, 17, 15, 1, 1, 14 };
            case 'A' -> new int[] { 14, 17, 17, 31, 17, 17, 17 };
            case 'B' -> new int[] { 30, 17, 17, 30, 17, 17, 30 };
            case 'C' -> new int[] { 14, 17, 16, 16, 16, 17, 14 };
            case 'D' -> new int[] { 30, 17, 17, 17, 17, 17, 30 };
            case 'E' -> new int[] { 31, 16, 16, 30, 16, 16, 31 };
            case 'F' -> new int[] { 31, 16, 16, 30, 16, 16, 16 };
            case 'G' -> new int[] { 14, 17, 16, 23, 17, 17, 15 };
            case 'H' -> new int[] { 17, 17, 17, 31, 17, 17, 17 };
            case 'I' -> new int[] { 14, 4, 4, 4, 4, 4, 14 };
            case 'J' -> new int[] { 7, 2, 2, 2, 2, 18, 12 };
            case 'L' -> new int[] { 16, 16, 16, 16, 16, 16, 31 };
            case 'M' -> new int[] { 17, 27, 21, 21, 17, 17, 17 };
            case 'N' -> new int[] { 17, 25, 21, 19, 17, 17, 17 };
            case 'O' -> new int[] { 14, 17, 17, 17, 17, 17, 14 };
            case 'P' -> new int[] { 30, 17, 17, 30, 16, 16, 16 };
            case 'Q' -> new int[] { 14, 17, 17, 17, 21, 18, 13 };
            case 'R' -> new int[] { 30, 17, 17, 30, 20, 18, 17 };
            case 'S' -> new int[] { 15, 16, 16, 14, 1, 1, 30 };
            case 'T' -> new int[] { 31, 4, 4, 4, 4, 4, 4 };
            case 'U' -> new int[] { 17, 17, 17, 17, 17, 17, 14 };
            case 'V' -> new int[] { 17, 17, 17, 17, 17, 10, 4 };
            case 'X' -> new int[] { 17, 17, 10, 4, 10, 17, 17 };
            case 'Y' -> new int[] { 17, 17, 10, 4, 4, 4, 4 };
            case ':' -> new int[] { 0, 0, 4, 0, 4, 0, 0 };
            case '°' -> new int[] { 6, 9, 9, 6, 0, 0, 0 };
            default -> new int[ROWS];
        };
    }
}
