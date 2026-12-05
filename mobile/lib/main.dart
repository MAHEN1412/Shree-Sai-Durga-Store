// SSD Kirana (customers) and SSD Admin (shop) — one Flutter app, two builds.
// It shows the shop website full screen and adds what a website can't do alone:
// opening UPI / WhatsApp / phone apps, camera for product photos, order alerts.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

const appKind = String.fromEnvironment('APP_KIND', defaultValue: 'customer');
const siteUrl = String.fromEnvironment('SITE_URL', defaultValue: 'https://shreesaidurgastore.netlify.app');
const buildNo = int.fromEnvironment('BUILD', defaultValue: 0);
const isAdmin = appKind == 'admin';

const barColor = isAdmin ? Color(0xFF0F172A) : Color(0xFF166534);
const pageColor = Color(0xFFF6F7F5);
final notifications = FlutterLocalNotificationsPlugin();

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const SsdApp());
}

class SsdApp extends StatelessWidget {
  const SsdApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: isAdmin ? 'SSD Admin' : 'SSD Kirana',
      theme: ThemeData(colorSchemeSeed: barColor, useMaterial3: true),
      home: const ShopScreen(),
    );
  }
}

class ShopScreen extends StatefulWidget {
  const ShopScreen({super.key});

  @override
  State<ShopScreen> createState() => _ShopScreenState();
}

class _ShopScreenState extends State<ShopScreen> {
  late final WebViewController _web;
  int _progress = 0;
  bool _offline = false;
  final _picker = ImagePicker();

  String get _startUrl => siteUrl + (isAdmin ? '/admin' : '/');

  @override
  void initState() {
    super.initState();
    _web = _createController();
    _setup();
  }

  WebViewController _createController() {
    final PlatformWebViewControllerCreationParams params;
    if (WebViewPlatform.instance is WebKitWebViewPlatform) {
      params = WebKitWebViewControllerCreationParams(
        allowsInlineMediaPlayback: true,
        mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
      );
    } else {
      params = const PlatformWebViewControllerCreationParams();
    }
    return WebViewController.fromPlatformCreationParams(params);
  }

  Future<void> _setup() async {
    // The website uses this to show the right screens and to offer app updates.
    final defaultUa = await _web.getUserAgent();
    final ua = '${defaultUa ?? 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Mobile Safari/537.36'}'
        ' SSDKiranaApp/$appKind/$buildNo';

    // After an app update, drop pages cached by the old version.
    final prefs = await SharedPreferences.getInstance();
    if (prefs.getInt('version') != buildNo) {
      await _web.clearCache();
      await prefs.setInt('version', buildNo);
    }

    await _web.setJavaScriptMode(JavaScriptMode.unrestricted);
    await _web.setUserAgent(ua);
    await _web.setBackgroundColor(pageColor);
    await _web.addJavaScriptChannel('SSDAppChannel', onMessageReceived: _onBridgeMessage);
    await _web.setNavigationDelegate(NavigationDelegate(
      onProgress: (p) => setState(() => _progress = p),
      onPageStarted: (_) => setState(() => _progress = 5),
      onPageFinished: (_) {
        setState(() => _progress = 100);
        _injectBridge();
      },
      onWebResourceError: (e) {
        if (e.isForMainFrame == true && !_offline) _showOffline();
      },
      onNavigationRequest: (req) => _handleUrl(req.url),
    ));

    final platform = _web.platform;
    if (platform is AndroidWebViewController) {
      await platform.setMediaPlaybackRequiresUserGesture(false);
      await platform.setOnShowFileSelector(_pickFiles);
    }

    if (isAdmin) await _setupNotifications();
    await _web.loadRequest(Uri.parse(_startUrl));
  }

  // ------------------------------------------------------------ links

  /// Shop pages stay inside the app; UPI, phone, WhatsApp and Maps open their own apps.
  NavigationDecision _handleUrl(String url) {
    final uri = Uri.tryParse(url);
    if (uri == null) return NavigationDecision.prevent;
    final scheme = uri.scheme.toLowerCase();
    final host = uri.host.toLowerCase();

    if (scheme == 'http' || scheme == 'https' || scheme == 'about' || scheme == 'data') {
      final external = host == 'wa.me' ||
          host == 'api.whatsapp.com' ||
          host == 'maps.google.com' ||
          host == 'maps.app.goo.gl' ||
          ((host == 'www.google.com' || host == 'google.com') && uri.path.startsWith('/maps'));
      if (external) {
        _openExternal(uri);
        return NavigationDecision.prevent;
      }
      _offline = false;
      return NavigationDecision.navigate;
    }

    if (scheme == 'intent') {
      _openIntentUrl(url);
      return NavigationDecision.prevent;
    }

    // upi:, tel:, mailto:, whatsapp:, tez:, phonepe:, paytmmp: … → the matching app
    _openExternal(uri, failMessage: scheme == 'upi' ? 'No UPI app found on this phone' : 'No app found to open this');
    return NavigationDecision.prevent;
  }

  /// Android "intent://…#Intent;scheme=upi;package=…;S.browser_fallback_url=…;end" links.
  Future<void> _openIntentUrl(String url) async {
    final hash = url.indexOf('#Intent;');
    final body = hash > 0 ? url.substring('intent://'.length, hash) : url.substring('intent://'.length);
    final params = <String, String>{};
    if (hash > 0) {
      for (final part in url.substring(hash + 8).split(';')) {
        final eq = part.indexOf('=');
        if (eq > 0) params[part.substring(0, eq)] = Uri.decodeComponent(part.substring(eq + 1));
      }
    }
    final target = Uri.tryParse('${params['scheme'] ?? 'https'}://$body');
    if (target != null && await _tryLaunch(target)) return;
    final fallback = params['S.browser_fallback_url'];
    if (fallback != null) {
      await _web.loadRequest(Uri.parse(fallback));
    } else if (params['package'] != null) {
      await _tryLaunch(Uri.parse('market://details?id=${params['package']}'));
    }
  }

  Future<bool> _tryLaunch(Uri uri) async {
    try {
      return await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      return false;
    }
  }

  Future<void> _openExternal(Uri uri, {String failMessage = 'No app found to open this'}) async {
    if (!await _tryLaunch(uri)) _toast(failMessage);
  }

  void _toast(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  void _showOffline() {
    _offline = true;
    final html = '''
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:sans-serif;text-align:center;padding:64px 20px;color:#1c1917">
<div style="font-size:48px">📶</div><h2>No internet connection</h2>
<p style="color:#57534e">Please check your mobile data or Wi-Fi and try again.</p>
<p style="color:#57534e">ఇంటర్నెట్ లేదు. మొబైల్ డేటా లేదా Wi-Fi చూసి మళ్ళీ ప్రయత్నించండి.</p>
<button onclick="location.href='$_startUrl'" style="margin-top:12px;padding:12px 28px;border:0;border-radius:10px;
background:#15803d;color:#fff;font-size:16px;font-weight:600">Try again</button></body></html>''';
    _web.loadHtmlString(html, baseUrl: siteUrl);
  }

  // ------------------------------------------------------- photo upload (Android)

  Future<List<String>> _pickFiles(FileSelectorParams params) async {
    final wantsImage =
        params.acceptTypes.isEmpty || params.acceptTypes.any((t) => t.isEmpty || t.startsWith('image'));
    if (!wantsImage) return [];
    ImageSource? source = params.isCaptureEnabled ? ImageSource.camera : null;
    source ??= await showModalBottomSheet<ImageSource>(
      context: context,
      builder: (c) => SafeArea(
        child: Wrap(children: [
          ListTile(
            leading: const Icon(Icons.photo_camera),
            title: const Text('Camera / కెమెరా'),
            onTap: () => Navigator.pop(c, ImageSource.camera),
          ),
          ListTile(
            leading: const Icon(Icons.photo_library),
            title: const Text('Gallery / గ్యాలరీ'),
            onTap: () => Navigator.pop(c, ImageSource.gallery),
          ),
        ]),
      ),
    );
    if (source == null) return [];
    final file = await _picker.pickImage(source: source, maxWidth: 1600, imageQuality: 90);
    if (file == null) return [];
    return [Uri.file(file.path).toString()];
  }

  // ------------------------------------------------------- new-order alerts (admin)

  /// The admin page calls window.SSDApp.notifyOrder(title, body) when an order arrives.
  Future<void> _injectBridge() async {
    await _web.runJavaScript('''
      window.SSDApp = {
        isApp: function () { return true; },
        notifyOrder: function (t, b) { SSDAppChannel.postMessage(JSON.stringify({ t: t, b: b })); }
      };''');
  }

  void _onBridgeMessage(JavaScriptMessage m) {
    if (!isAdmin) return;
    try {
      final data = jsonDecode(m.message) as Map<String, dynamic>;
      _showOrderNotification('${data['t']}', '${data['b']}');
    } catch (_) {}
  }

  Future<void> _setupNotifications() async {
    await notifications.initialize(
      const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(),
      ),
      onDidReceiveNotificationResponse: (_) => _web.loadRequest(Uri.parse('$siteUrl/admin/orders')),
    );
    await notifications
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.requestNotificationsPermission();
  }

  Future<void> _showOrderNotification(String title, String body) {
    return notifications.show(
      DateTime.now().millisecondsSinceEpoch ~/ 1000 % 100000,
      title,
      body,
      const NotificationDetails(
        android: AndroidNotificationDetails(
          'orders',
          'New orders',
          channelDescription: 'Rings when a customer places an order',
          importance: Importance.max,
          priority: Priority.high,
        ),
        iOS: DarwinNotificationDetails(presentSound: true),
      ),
    );
  }

  // ------------------------------------------------------------ screen

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: barColor,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
      ),
      child: PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, _) async {
          if (didPop) return;
          if (await _web.canGoBack()) {
            await _web.goBack();
          } else {
            await SystemNavigator.pop();
          }
        },
        child: Scaffold(
          backgroundColor: Colors.white,
          body: Column(children: [
            Container(height: MediaQuery.of(context).padding.top, color: barColor),
            Expanded(
              child: SafeArea(
                top: false,
                child: Stack(children: [
                  WebViewWidget(controller: _web),
                  if (_progress < 100)
                    LinearProgressIndicator(
                      value: _progress / 100,
                      minHeight: 3,
                      color: isAdmin ? const Color(0xFF6366F1) : const Color(0xFFFACC15),
                      backgroundColor: Colors.transparent,
                    ),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
