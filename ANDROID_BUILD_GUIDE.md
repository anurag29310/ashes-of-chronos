# 📱 Android Installation & Native Build Guide

**Ashes of Chronos: The Last Mnemonist** is engineered from the ground up for **Android** using hardware-accelerated WebGL shaders, multi-touch virtual joystick + right-thumb combat arc, WebAudio procedural synthesis, and **Capacitor 7 Native Android** (`com.anurag.ashesofchronos`) with native haptic feedback and immersive sticky landscape fullscreen.

You can play on any Android phone or tablet in **3 ways**:

---

## Option 1: Direct One-Tap Android `.apk` Install (Recommended)

Every push to `main` automatically compiles a native installable Android `.apk` via GitHub Actions (`.github/workflows/android-apk.yml`) and publishes it to **GitHub Releases**:

1. On your Android device, open the [**Releases Page**](https://github.com/anurag29310/ashes-of-chronos/releases) of this repository.
2. Download **`Ashes-of-Chronos-v1.0.0-Android.apk`**.
3. Tap the downloaded `.apk` notification (if prompted by Android, toggle *"Allow from this source"*).
4. Launch **Ashes of Chronos** from your app drawer! It automatically locks into `sensorLandscape` immersive fullscreen mode with hardware-accelerated WebGL and haptic vibration.

*(You can also download the `.apk` artifact from any run under the **Actions -> Build Android APK & Release** tab.)*

---

## Option 2: Instant Zero-Download Android PWA (Play in Browser or Install to Home Screen)

1. Open [**`https://anurag29310.github.io/ashes-of-chronos/`**](https://anurag29310.github.io/ashes-of-chronos/) in **Google Chrome** on Android.
2. Tap **"📲 INSTALL NATIVE ANDROID APP"** on the Title Screen (or Chrome Menu `⋮` → **Add to Home screen / Install app**).
3. The Service Worker (`public/sw.js`) caches all WebGL shaders, character art, and code for **100% offline play**.

---

## Option 3: Build & Debug Locally in Android Studio

### Prerequisites
- **Node.js** `>= 20` & `npm`
- **JDK 21** (Temurin / OpenJDK)
- **Android Studio** (Ladybug or newer) with **Android SDK Platform 35**

### Step-by-Step Commands

```bash
# 1. Clone the repository and install dependencies
git clone https://github.com/anurag29310/ashes-of-chronos.git
cd ashes-of-chronos
npm install

# 2. Build the production TypeScript + Three.js WebGL bundle & sync to Android
npm run android:sync

# 3A. Open in Android Studio to run on a physical USB-connected phone or Emulator
npm run android:open

# 3B. Or build the APK directly from the terminal via Gradle
cd android
./gradlew assembleDebug
# Output APK: android/app/build/outputs/apk/debug/app-debug.apk
```

---

## ⚙️ Android Performance & Controls Tips
- **Multi-Touch Architecture:** Hold and drag anywhere in the bottom-left **Virtual Joystick** zone with your left thumb while simultaneously tapping **SLASH**, **DASH**, **PARRY**, and **SEVER** with your right thumb.
- **Graphics Quality Presets:** Tap `⚙️` on the Title or Pause screen to switch between:
  - `ULTRA`: Full-strength HDR `UnrealBloomPass` + radial Chromatic Aberration + Chrono-Breach ripple GLSL shader.
  - `HIGH` *(Default)*: Balanced HDR bloom + custom Chronos GLSL post-processing for 60 FPS on mid/flagship Android GPUs.
  - `PERFORMANCE`: Bypasses multi-pass bloom for maximum battery life and 60 FPS on entry-level devices.
