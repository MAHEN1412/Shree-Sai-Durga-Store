package com.ssdkirana.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

/**
 * The whole app is the shop website shown full screen. The customer app opens
 * the shop (/), the admin app opens the admin panel (/admin). This class adds what
 * a browser tab can't do: open UPI/phone/WhatsApp apps, pick photos, and show
 * Android notifications for new orders in the admin app.
 */
public class MainActivity extends Activity {

    private static final int FILE_REQUEST = 1001;
    private static final int NOTIFY_PERMISSION_REQUEST = 1002;
    private static final String CHANNEL_ID = "new_orders";

    private WebView webView;
    private ProgressBar progress;
    private ValueCallback<Uri[]> fileCallback;
    private String siteHost;
    private boolean showingOfflinePage = false;
    private String pushToken;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        siteHost = Uri.parse(BuildConfig.SITE_URL).getHost();

        FrameLayout root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        root.addView(progress, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, 8));
        setContentView(root);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportMultipleWindows(false); // target=_blank links open in the same view
        s.setMediaPlaybackRequiresUserGesture(false);
        // e.g. "SSDKiranaApp/admin/5": the website uses this to show the right screens
        // and to offer an update when a newer app version exists.
        s.setUserAgentString(s.getUserAgentString() + " SSDKiranaApp/" + (BuildConfig.IS_ADMIN_APP ? "admin" : "customer")
                + "/" + BuildConfig.VERSION_CODE);

        // After an app update, drop pages cached by the old version.
        SharedPreferences prefs = getSharedPreferences("ssd", MODE_PRIVATE);
        if (prefs.getInt("version", 0) != BuildConfig.VERSION_CODE) {
            webView.clearCache(true);
            prefs.edit().putInt("version", BuildConfig.VERSION_CODE).apply();
        }

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true); // needed by Razorpay

        webView.addJavascriptInterface(new AppBridge(this), "SSDApp");
        webView.setWebViewClient(new ShopWebViewClient());
        webView.setWebChromeClient(new ShopChromeClient());

        if (BuildConfig.IS_ADMIN_APP) {
            createNotificationChannel(this);
            askNotificationPermission();
            Push.start(this); // Firebase alerts (admin app only, when set up)
        }

        String openPath = getIntent() != null ? getIntent().getStringExtra("open_path") : null;
        if (openPath != null && openPath.startsWith("/")) {
            webView.loadUrl(BuildConfig.SITE_URL + openPath);
        } else if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(startUrl());
        }
    }

    private String startUrl() {
        return BuildConfig.SITE_URL + BuildConfig.START_PATH;
    }

    // ---------------------------------------------------------------- links

    private class ShopWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUrl(request.getUrl());
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            progress.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            progress.setVisibility(View.GONE);
            CookieManager.getInstance().flush();
            injectPushToken();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame() && !showingOfflinePage) {
                showOfflinePage(request.getUrl().toString());
            }
        }
    }

    /** Returns true when the link is handled outside the app (UPI, phone, WhatsApp, Maps). */
    private boolean handleUrl(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();

        if (scheme.equals("http") || scheme.equals("https")) {
            boolean external = host.equals("wa.me") || host.equals("api.whatsapp.com")
                    || host.equals("maps.google.com") || host.equals("maps.app.goo.gl")
                    || ((host.equals("www.google.com") || host.equals("google.com"))
                        && uri.getPath() != null && uri.getPath().startsWith("/maps"));
            if (external) {
                openExternal(new Intent(Intent.ACTION_VIEW, uri));
                return true;
            }
            showingOfflinePage = false;
            return false; // shop pages, Razorpay and bank pages stay inside the app
        }

        if (scheme.equals("intent")) {
            try {
                Intent intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                intent.setComponent(null);
                intent.setSelector(null);
                if (!tryStart(intent)) {
                    String fallback = intent.getStringExtra("browser_fallback_url");
                    if (fallback != null) webView.loadUrl(fallback);
                    else if (intent.getPackage() != null) {
                        openExternal(new Intent(Intent.ACTION_VIEW,
                                Uri.parse("market://details?id=" + intent.getPackage())));
                    }
                }
            } catch (Exception e) {
                toast("Could not open that app");
            }
            return true;
        }

        // upi:, tel:, mailto:, whatsapp:, tez:, phonepe:, paytmmp: ... → the matching app
        Intent intent = new Intent(scheme.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, uri);
        if (!tryStart(intent)) {
            toast(scheme.equals("upi") ? "No UPI app found on this phone" : "No app found to open this");
        }
        return true;
    }

    private boolean tryStart(Intent intent) {
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    private void openExternal(Intent intent) {
        if (!tryStart(intent)) toast("No app found to open this");
    }

    private void showOfflinePage(final String failedUrl) {
        showingOfflinePage = true;
        String retry = failedUrl.startsWith("http") ? failedUrl : startUrl();
        String html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                + "<body style='font-family:sans-serif;text-align:center;padding:64px 20px;color:#1c1917'>"
                + "<div style='font-size:48px'>📶</div><h2>No internet connection</h2>"
                + "<p style='color:#57534e'>Please check your mobile data or Wi-Fi and try again.</p>"
                + "<button onclick=\"location.href='" + retry.replace("'", "%27") + "'\" "
                + "style='margin-top:12px;padding:12px 28px;border:0;border-radius:10px;background:#15803d;"
                + "color:#fff;font-size:16px;font-weight:600'>Try again</button></body></html>";
        webView.loadDataWithBaseURL(BuildConfig.SITE_URL, html, "text/html", "UTF-8", null);
    }

    // ----------------------------------------------------- photo upload

    private class ShopChromeClient extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            progress.setProgress(newProgress);
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            String[] types = params.getAcceptTypes();
            boolean image = types.length > 0 && types[0] != null && types[0].startsWith("image");
            pick.setType(image ? "image/*" : "*/*");
            try {
                startActivityForResult(Intent.createChooser(pick, image ? "Choose photo" : "Choose file"), FILE_REQUEST);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                toast("No app found to choose files");
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_REQUEST && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // -------------------------------------------- new-order notifications

    /** Called from the admin web page (window.SSDApp.notifyOrder) when a new order arrives. */
    public static class AppBridge {
        private final MainActivity activity;

        AppBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public boolean isApp() {
            return true;
        }

        @JavascriptInterface
        public void notifyOrder(String title, String body) {
            if (BuildConfig.IS_ADMIN_APP) MainActivity.showOrderNotification(activity, title, body);
        }
    }

    /** Called by Push when Firebase gives this phone its token; the admin web page saves it. */
    void onPushToken(String token) {
        pushToken = token;
        injectPushToken();
    }

    private void injectPushToken() {
        if (pushToken == null || webView == null) return;
        webView.evaluateJavascript("window.__ssdPushToken=" + JSONObject.quote(pushToken)
                + ";window.dispatchEvent(new Event('ssd-push-token'));", null);
    }

    static void createNotificationChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "New orders", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("Rings when a customer places an order");
        channel.enableVibration(true);
        channel.setVibrationPattern(new long[] {0, 500, 250, 500, 250, 500});
        channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.createNotificationChannel(channel);
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, NOTIFY_PERMISSION_REQUEST);
        }
    }

    static void showOrderNotification(Context context, String title, String body) {
        createNotificationChannel(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("open_path", "/admin/orders");
        PendingIntent pi = PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(context, CHANNEL_ID)
                : new Notification.Builder(context);
        b.setSmallIcon(android.R.drawable.stat_notify_more)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .setCategory(Notification.CATEGORY_MESSAGE);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            b.setPriority(Notification.PRIORITY_HIGH)
                    .setDefaults(Notification.DEFAULT_ALL);
        }
        nm.notify((int) (System.currentTimeMillis() % Integer.MAX_VALUE), b.build());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String path = intent.getStringExtra("open_path");
        if (path != null && path.startsWith("/")) webView.loadUrl(BuildConfig.SITE_URL + path);
    }

    // ------------------------------------------------------------ lifecycle

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
        if (BuildConfig.IS_ADMIN_APP) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override
    protected void onPause() {
        CookieManager.getInstance().flush();
        // The admin app keeps running in the background so new-order alerts still arrive.
        if (!BuildConfig.IS_ADMIN_APP) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        webView.destroy();
        super.onDestroy();
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }
}
