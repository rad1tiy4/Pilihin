plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "dev.timecraft.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.timecraft.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 4
        versionName = "1.2.1"
    }

    signingConfigs {
        create("timecraftRelease") {
            val secretPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (!secretPath.isNullOrBlank() && file(secretPath).exists()) {
                storeFile = file(secretPath)
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD") ?: ""
                keyAlias = System.getenv("ANDROID_KEY_ALIAS") ?: "timecraft"
                keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
                    ?: (System.getenv("ANDROID_KEYSTORE_PASSWORD") ?: "")
            } else {
                // Deterministic community debug keystore so SHA-1 matches Google OAuth Credential Manager
                // and updates install cleanly without uninstalling. Set ANDROID_KEYSTORE_* secrets for Play Store.
                storeFile = file("debug.keystore")
                storeType = "PKCS12"
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("timecraftRelease")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
