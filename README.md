# Üçler Makina – UclerSystem

React Native (Expo) ile geliştirilen mobil uygulama. JavaScript + JSX, Android ve iOS desteği.

Şu an yalnızca ana ekran vardır: "Tekrardan Hoş Geldin!" ve "Giriş Yap" butonu. Butona basınca "YAKINDA" modalı açılır. Gerçek giriş sistemi henüz yoktur.

## Tasarım

Beyaz-mavi tema, koyu tema ve gradient yok. Tüm renkler `src/theme/colors.js` içinde:

| Rol | Renk |
| --- | --- |
| Ana arka plan | `#FFFFFF` |
| İkincil arka plan | `#F5F9FF` |
| Ana mavi | `#1677FF` |
| Koyu mavi | `#0956C7` |
| Ana metin | `#172B4D` |
| İkincil metin | `#718096` |
| Kenarlık | `#E5EEFA` |

Tüm ikonlar `react-native-svg` ile ayrı JSX bileşenleridir (`src/assets/icons/`). Emoji, unicode ikon ve PNG ikon kullanılmaz.

## Klasör yapısı

```
UclerSystem/
├── App.jsx
├── index.js
├── app.json
├── eas.json
├── babel.config.js
├── package.json
└── src/
    ├── components/   PrimaryButton.jsx, ComingSoonModal.jsx
    ├── screens/      HomeScreen.jsx
    ├── assets/icons/ WaveIcon.jsx, InfoIcon.jsx
    └── theme/        colors.js, typography.js, index.js
```

Yeni modüller için `src/screens`, `src/components` altına ekleme yapılır; navigasyon ihtiyacı doğunca `App.jsx` içine eklenir.

## Kurulum ve geliştirme

Gereksinimler: Node.js 18+ ve npm.

```bash
npm install
npx expo install --fix   # bağımlılıkları kurulu Expo SDK sürümüyle hizalar
npx expo start
```

Telefonda Expo Go ile QR kodu okutun veya `a` (Android) / `i` (iOS simülatörü, yalnızca macOS) tuşuna basın.

## Derleme (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build:configure   # ilk seferde proje ID'sini app.json'a ekler
```

### Android APK (test)

```bash
npm run build:android:preview
```

`preview` profili kurulabilir **APK** üretir. Çıktı bağlantısı build bitince terminalde ve expo.dev'de görünür.

### Android AAB (Google Play)

```bash
npm run build:android:production
```

`production` profili Play Store için **AAB** üretir. Play'e göndermek için `eas submit --platform android` kullanılır (Google Play servis hesabı anahtarı gerekir).

### iOS IPA

```bash
npm run build:ios
```

`production` profili **IPA** üretir. Bundle Identifier: `com.uclermakina.uclersystem` (`app.json` içinde; yayın öncesi kendi kimliğinizle değiştirebilirsiniz).

#### Apple imzalama gereksinimleri

- Ücretli **Apple Developer Program** üyeliği (yıllık).
- App Store Connect'te aynı Bundle Identifier ile uygulama kaydı.
- EAS ilk iOS build'inde Apple hesabınızla giriş ister ve **Distribution Certificate** ile **Provisioning Profile**'ı sizin için oluşturup saklayabilir (`eas credentials` ile yönetilir). Elle sağlamak da mümkündür.
- Cihazlara App Store dışında dağıtım için ad-hoc profil ve cihaz UDID kaydı gerekir (`eas device:create`); `store` dağıtımı TestFlight/App Store içindir.
- Yayın için `eas submit --platform ios` (App Store Connect API anahtarı veya Apple ID ile).

### Notlar

- Uygulama ikonu `assets/icon.png`, Android ikonu `assets/adaptive-icon.png`, açılış görseli `assets/splash-icon.png` (hepsi 1024x1024). Değiştirmek için aynı isimle üzerine yazın.
- `.gitignore` imzalama dosyalarını (`*.jks`, `*.p8`, `*.p12`, `*.mobileprovision`) dışarıda bırakır; bunları depoya eklemeyin.
