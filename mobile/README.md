# SSD Flutter apps

One Flutter project, two apps:

| App | Android package | iPhone bundle | Opens |
|---|---|---|---|
| SSD Kirana (customers) | com.ssdkirana.shop | com.ssdkirana.shop | `/` |
| SSD Admin (shop) | com.ssdkirana.admin | com.ssdkirana.admin | `/admin` |

GitHub builds them (`.github/workflows/flutter-apps.yml`) on every change in `mobile/`.
Android APKs appear on the Releases page ("android-apps"). They are signed with the same
key as the earlier apps, so they install over them.

Local build: `flutter create --org com.ssdkirana --project-name ssd_app --platforms android,ios .`
then `SSD_APP_KIND=admin SSD_BUILD=101 flutter build apk --dart-define=APP_KIND=admin --dart-define=BUILD=101`.

iPhone: needs an Apple Developer account to sign and publish (TestFlight / App Store).
