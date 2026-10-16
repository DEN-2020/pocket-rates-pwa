# Android-сборка и разработка (Windows 11 + Capacitor 8)

## Архитектура Android-приложения

Android-приложение Pocket Rates построено поверх единой кодовой базы React + TypeScript + Vite с использованием **Capacitor 8**:
- **Application ID:** `com.den2020.pocketrates`
- **Web directory:** `dist/` (локальные ассеты упаковываются внутрь APK и отдаются через `WebViewAssetLoader` по схеме `https://localhost`).
- **Разделение Web/PWA и Android:**
  - На GitHub Pages (`--mode pages`) сохраняется `base: '/pocket-rates-pwa/'` и активная регистрация Service Worker.
  - Внутри нативного контейнера Capacitor (`Capacitor.isNativePlatform() === true`) Service Worker **не регистрируется** (существующие SW-регистрации снимаются), чтобы исключить кеш-конфликты с `WebViewAssetLoader` при обновлении APK и инъекции нативных плагинов.
- **Сетевая безопасность:** `android:usesCleartextTraffic="false"` — разрешены только HTTPS-запросы к публичным API (`https://api.frankfurter.dev` и `https://api.coingecko.com`). Никаких API-ключей или секретов в коде и ресурсах нет.
- **Системная интеграция:**
  - Кнопка **Android Back** (`@capacitor/app`): сначала закрывает открытые модальные окна выбора/управления валютами, затем при нахождении на вкладках «Графики», «Мой курс» или «Настройки» возвращает пользователя на главный экран «Конвертер», а с главного экрана сворачивает приложение (`minimizeApp()`).
  - **Системные отступы и клавиатура:** `MainActivity` учитывает `WindowInsetsCompat.Type.systemBars() | displayCutout() | ime()`, а в `AndroidManifest.xml` задан режим `android:windowSoftInputMode="adjustResize"`.
  - **Статус-бар и Splash Screen:** синхронизируются с выбранной темой оформления (`@capacitor/status-bar`, `@capacitor/splash-screen`, Android 12+ `Theme.SplashScreen`).

---

## Требования к окружению (Windows 11)

1. **Node.js:** 22 LTS / 24 LTS и **npm** 11+.
2. **JDK:** Java 21 (рекомендуется для Android Gradle Plugin 8.13) или совместимый JDK, прописанный в `JAVA_HOME`.
3. **Android SDK:** установлен через Android Studio (`%LOCALAPPDATA%\Android\Sdk`), включая:
   - `platforms;android-36`
   - `build-tools;36.0.0`
   - `platform-tools` (`adb`)

Переменные окружения в PowerShell (если не заданы глобально):
```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = "$env:LOCALAPPDATA\Android\Sdk"
```

---

## Локальная сборка Debug APK (PowerShell)

Из корня репозитория выполните:

```powershell
# 1. Установка зависимостей и проверка типов/тестов
npm ci
npm run typecheck
npm test

# 2. Production-сборка веб-приложения
npm run build

# 3. Синхронизация веб-бандла и плагинов с проектом Android
npx cap sync android

# 4. Сборка Debug APK через Gradle Wrapper
cd android
.\gradlew.bat assembleDebug
cd ..
```

Готовый установочный файл для тестирования создаётся по пути:
```text
android\app\build\outputs\apk\debug\app-debug.apk
```

> **Примечание для PowerShell:** при запуске сборки для GitHub Pages с передачей аргументов через npm в PowerShell экранируйте `--` кавычками:
> ```powershell
> npm run build '--' --mode pages
> ```

---

## Установка и отладка на устройстве или эмуляторе

1. Включите **Отладку по USB (USB Debugging)** на Android-смартфоне или запустите Android Virtual Device (AVD).
2. Проверьте подключение устройства:
   ```powershell
   adb devices -l
   ```
3. Установите собранный Debug APK:
   ```powershell
   adb install -r android\app\build\outputs\apk\debug\app-debug.apk
   ```
4. Запустите приложение и проверьте логи:
   ```powershell
   adb shell am start -n com.den2020.pocketrates/.MainActivity
   adb logcat -d | Select-String -Pattern "pocketrates|Capacitor|chromium"
   ```

---

## Подготовка подписанного Release APK и AAB (без хранения ключей в Git)

`android/app/build.gradle` настроен на автоматическую подпись релизной сборки при наличии внешнего файла `android/keystore.properties` или переменных окружения. **Никогда не коммитьте `.jks`/`.keystore` и `keystore.properties` в Git** (они добавлены в `.gitignore`).

### Шаг 1. Создание приватного ключа (один раз, вне репозитория)
```powershell
keytool -genkeypair -v `
  -keystore "$HOME\.android\pocket-rates-release.jks" `
  -alias pocketrates `
  -keyalg RSA -keysize 2048 -validity 10000
```

### Шаг 2. Передача параметров подписи

**Вариант А — через `android/keystore.properties` (локально, игнорируется Git):**
```ini
storeFile=C:/Users/Admin/.android/pocket-rates-release.jks
storePassword=ВАШ_ПАРОЛЬ_ХРАНИЛИЩА
keyAlias=pocketrates
keyPassword=ВАШ_ПАРОЛЬ_КЛЮЧА
```

**Вариант Б — через переменные окружения (CI / PowerShell):**
```powershell
$env:POCKET_RATES_KEYSTORE_FILE = "C:\Users\Admin\.android\pocket-rates-release.jks"
$env:POCKET_RATES_KEYSTORE_PASSWORD = "..."
$env:POCKET_RATES_KEY_ALIAS = "pocketrates"
$env:POCKET_RATES_KEY_PASSWORD = "..."
```

### Шаг 3. Сборка Release APK и Android App Bundle (AAB)
```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleRelease bundleRelease
```

Артефакты релиза:
- **Release APK:** `android\app\build\outputs\apk\release\app-release.apk`
- **Release AAB (для Google Play):** `android\app\build\outputs\bundle\release\app-release.aab`
