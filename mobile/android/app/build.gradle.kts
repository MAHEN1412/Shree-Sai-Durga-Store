// SSD Kirana / SSD Admin — the build picks which app from the SSD_APP_KIND environment variable.
plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

val appKind = System.getenv("SSD_APP_KIND") ?: "customer"
val isAdmin = appKind == "admin"
val buildNo = (System.getenv("SSD_BUILD") ?: "1").toInt()
// Same signing key as the earlier apps, so the new app installs over the old one.
val keystore = System.getenv("ANDROID_KEYSTORE_FILE") ?: "../../../android/app/ssd-shared.jks"

android {
    namespace = "com.ssdkirana.ssd_app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    defaultConfig {
        applicationId = if (isAdmin) "com.ssdkirana.admin" else "com.ssdkirana.shop"
        minSdk = 23
        targetSdk = flutter.targetSdkVersion
        versionCode = buildNo
        versionName = "1.0.$buildNo"
        manifestPlaceholders["appName"] = if (isAdmin) "SSD Admin" else "SSD Kirana"
    }

    signingConfigs {
        create("release") {
            storeFile = file(keystore)
            storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD") ?: "ssdkirana"
            keyAlias = System.getenv("ANDROID_KEY_ALIAS") ?: "ssd"
            keyPassword = System.getenv("ANDROID_KEY_PASSWORD") ?: "ssdkirana"
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}

flutter {
    source = "../.."
}
