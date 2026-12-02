package com.ssdkirana.app;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/**
 * Receives Firebase new-order messages. When the app is closed or in the background,
 * Android shows the notification itself (channel "new_orders", with sound). This
 * method runs only while the app is on screen, so we show it ourselves.
 */
public class OrderPushService extends FirebaseMessagingService {

    @Override
    public void onMessageReceived(RemoteMessage message) {
        RemoteMessage.Notification n = message.getNotification();
        if (n == null) return;
        MainActivity.showOrderNotification(this,
                n.getTitle() != null ? n.getTitle() : "New order",
                n.getBody() != null ? n.getBody() : "");
    }

    @Override
    public void onNewToken(String token) {
        // The open app picks up the new token on its next start (Push.start).
    }
}
