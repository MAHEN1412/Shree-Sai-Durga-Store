package com.ssdkirana.app;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;

/** Admin app: gets this phone's Firebase token and hands it to the web page, which saves it. */
final class Push {
    private Push() {}

    static void start(final MainActivity activity) {
        if (!AdminApp.firebaseConfigured() || FirebaseApp.getApps(activity).isEmpty()) return;
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
            if (task.isSuccessful() && task.getResult() != null) {
                activity.runOnUiThread(() -> activity.onPushToken(task.getResult()));
            }
        });
    }
}
