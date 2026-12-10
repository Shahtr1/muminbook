import { Capacitor } from '@capacitor/core';

// True inside the installed Android or iOS app. Browser visits return false.
export const isNativeApp = Capacitor.isNativePlatform();

// True only inside the installed Android app.
export const isAndroidApp = Capacitor.getPlatform() === 'android';
