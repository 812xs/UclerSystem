# Üçler Makina – UclerSystem

React Native (Expo) mobil uygulama, JavaScript + JSX. Şu an **yalnızca Android (APK)** hedeflenir.

Fabrika üretim takip uygulaması: yönetici işçi/makina/parça tanımlar, işçiler QR kodla giriş yapıp parçaları makinalarda işleme alır, yönetici anlık durumu görür.

## Roller ve akış

- **Giriş:** yalnızca şifre (ad soyad sorulmaz) veya işçiye özel sabit QR kod. Şifreler benzersiz olmak zorundadır.
- **Yönetici:** işçi (ad soyad + şifre), makina (ad) ve parça (ad + resim no) ekler; her biri için değişmeyen QR kod üretilir. Silme yoktur, QR kodlar sabit kalır. "Aktif İşlemler" ekranı işlemleri 5 sn'de bir yeniler.
- **Çalışan:** Makina QR okutarak makinayı hesabına ekler (aynı makina iki kez eklenemez). Parça QR okutunca hesabındaki makinalardan birini seçer:
  - parça boşta ise "İşleme Başlıyorum" → yönetici: *"A Parçası X Tarafından B Makinasında İşleme Alındı."*
  - parça zaten işlemde ise "İşleme Devam Ediyorum" → yönetici: *"A Parçası Z Tarafından C Makinasında İşleme Devam Ediyor."*
- QR içerikleri türe göre önek taşır (`UCLER:U:` işçi, `UCLER:M:` makina, `UCLER:P:` parça); yanlış türde kod okutulursa uygulama uyarır.

## Veritabanı ve güvenlik (Supabase)

Uygulamadaki anon anahtar APK içinden çıkarılabilir. Bu yüzden **tablolara doğrudan erişim tamamen kapalıdır**; uygulama yalnızca `supabase/migrations/002_secure_rpc.sql` içindeki fonksiyonları çağırır. Her fonksiyon oturum anahtarını ve rolü sunucuda doğrular, şifreler bcrypt ile saklanır, hatalı girişler sınırlandırılır (cihaz başına 8 deneme / 15 dk), oturumlar 12 saat geçerlidir.

### Kurulum (bir kez)

1. Supabase > **SQL Editor**: önce `001_initial_schema.sql`, sonra `002_secure_rpc.sql` dosyasının içeriğini çalıştırın. (001 daha önce çalıştırıldıysa yalnızca 002.)
2. İlk yöneticiyi oluşturun (şifreyi kendiniz belirleyin, en az 8 karakter, benzersiz):
   ```sql
   select bootstrap_admin('Yönetici Adı', 'GUCLU-BIR-SIFRE');
   ```
   Önceki sürümden kalan, eski şekilde hash'lenmiş kullanıcılar giriş yapamaz; işçileri yönetim panelinden yeniden ekleyin.
3. GitHub > Settings > Secrets and variables > Actions: `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY` (yalnızca anon/public anahtar; `service_role` anahtarını asla kullanmayın).
4. Yerel geliştirme için `.env.example` dosyasını `.env` olarak kopyalayıp doldurun.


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

APK, Android'in varsayılan debug anahtarıyla imzalıdır; telefona kurulur. Google Play için kendi anahtarınızla imzalı AAB gerekir.
