# Üçler Makina – UclerSystem

React Native (Expo) mobil uygulama, JavaScript + JSX. Şu an **yalnızca Android (APK)** hedeflenir.

Mevcut ekran: "Tekrardan Hoş Geldin!" ve "Giriş Yap" butonu; butona basınca "YAKINDA" modalı açılır. Gerçek giriş henüz yok.

## Tasarım

Beyaz-mavi tema, koyu tema ve gradient yok. Renkler `src/theme/colors.js` içinde. İkonlar `react-native-svg` ile ayrı JSX bileşenleri (`src/assets/icons/`). Emoji, unicode ve PNG ikon kullanılmaz.

## Klasör yapısı

```
App.jsx, index.js, app.json, eas.json, package.json
assets/        icon.png, adaptive-icon.png, splash-icon.png
.github/workflows/build.yml
src/
  components/  PrimaryButton.jsx, ComingSoonModal.jsx
  screens/     HomeScreen.jsx
  assets/icons/ WaveIcon.jsx, InfoIcon.jsx
  theme/       colors.js, typography.js, index.js
```

## Geliştirme

```bash
npm install
npx expo install --fix
npx expo start        # Android telefonda Expo Go ile QR okut
```

## APK derleme (GitHub Actions)

`main` dalına her push APK derler. Elle başlatmak: Actions sekmesi → "Build APK" → Run workflow.

Derleme bitince APK şu sabit linkte yayınlanır (zip'siz):
`https://github.com/812xs/UclerSystem/releases/download/latest/UclerMakina.apk`

Terminalden (GitHub CLI):

```bash
gh workflow run build.yml
gh run watch
```

APK, Android'in varsayılan debug anahtarıyla imzalıdır; telefona kurulur. Google Play için kendi anahtarınızla imzalı AAB gerekir (`eas.json` içindeki `production` profili AAB üretir).
