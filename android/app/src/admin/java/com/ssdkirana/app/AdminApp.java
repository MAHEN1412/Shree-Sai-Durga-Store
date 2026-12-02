package com.ssdkirana.app;

import android.app.Application;
import android.util.Log;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

/** Starts Firebase for the admin app (settings come from BuildConfig, set by the GitHub workflow). */
public class AdminApp extends Application {

    static boolean firebaseConfigured() {
        return !BuildConfig.FIREBASE_API_KEY.isEmpty()
                && !BuildConfig.FIREBASE_APP_ID.isEmpty()
                && !BuildConfig.FIREBASE_PROJECT_ID.isEmpty()
                && !BuildConfig.FIREBASE_SENDER_ID.isEmpty();
    }

    @Override
    public void onCreate() {
        super.onCreate();
        if (!firebaseConfigured()) {
            Log.i("SSDAdmin", "Firebase not configured: order alerts work only while the app is open");
            return;
        }
        if (FirebaseApp.getApps(this).isEmpty()) {
            FirebaseOptions options = new FirebaseOptions.Builder()
                    .setApiKey(BuildConfig.FIREBASE_API_KEY)
                    .setApplicationId(BuildConfig.FIREBASE_APP_ID)
                    .setProjectId(BuildConfig.FIREBASE_PROJECT_ID)
                    .setGcmSenderId(BuildConfig.FIREBASE_SENDER_ID)
                    .build();
            FirebaseApp.initializeApp(this, options);
        }
    }
}
