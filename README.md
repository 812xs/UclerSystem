# Üçler Makina

QR tabanlı üretim / çalışan / form yönetim sistemi.

| Klasör | İçerik |
|---|---|
| `supabase/` | Veritabanı şeması ve RPC fonksiyonları (`migrations/001..006`), ilk Kurucu için `seed.sql` |
| `mobile/` | Expo uygulaması (Android `.apk` / iOS `.ipa`) |
| `desktop/` | Electron yönetim paneli (Windows `.exe`) |
| `scripts/` | Sürüm ve Android imza yardımcıları |
| `.github/workflows/build.yml` | Otomatik sürüm + derleme + GitHub Release |

## Kurulum sırası

1. **Yeni bir Supabase projesi** oluşturun (referans projedeki veritabanını kullanmayın; tablo adları çakışır).
2. SQL Editor'de sırasıyla `supabase/migrations/001…004` dosyalarını çalıştırın.
3. `supabase/seed.sql` içindeki şifreyi değiştirip çalıştırın → ilk **Kurucu** hesabı (giriş yalnızca şifreyle).
4. `mobile/.env` ve `desktop/.env` dosyalarına (`.env.example`'dan kopyalayın) proje URL'si ve **anon** anahtarını yazın.
   `service_role` anahtarı hiçbir istemciye konmaz.
5. `mobile/README.md` ve `desktop/README.md` dosyalarındaki adımlarla çalıştırın / paketleyin.

## Roller

| Rol | Mobil uygulama | Mobil yönetim paneli | Masaüstü | Kullanıcı yönetimi |
|---|---|---|---|---|
| Kurucu | ✔ | ✔ | ✔ | Çalışan + Yetkili (tam yetki) |
| Geliştirici | ✔ | ✔ | ✔ | Çalışan + Yetkili (tam yetki) |
| Müdür | ✔ | ✔ | ✔ | Yalnız Çalışan |
| Teknik Ofis | ✔ | ✘ | ✔ | Çalışan + Yetkili (tam yetki) |
| Çalışan | ✔ | ✘ | ✘ | — |

Kurucu, Geliştirici ve Teknik Ofis eşit (tam) yetkilidir; diğerleri yalnızca kendinden düşük rütbeyi yönetir. Kullanıcı/makina/parça kayıtları pasife
alınabilir veya silinebilir (silinen kayıt listelerden kalkar, geçmiş kayıtlar korunur); QR kodları hiçbir zaman değişmez (veritabanı tetikleyicileriyle zorlanır).

## Giriş

Giriş **yalnızca şifre** ile yapılır (kullanıcı adı yok). Bu yüzden her kullanıcının şifresi benzersiz olmalıdır;
sunucu aynı şifrenin ikinci kez kullanılmasına izin vermez. Mobilde ayrıca kişisel QR ile giriş vardır.

## Sürümleme ve yayın

Tek sürüm kaynağı `version.json` (şu an **0.0.8**: mobil ve masaüstü aynı sürümü taşır).
`main`'e her push'ta GitHub Actions:

1. Sürümü belirler: `v<version>` etiketi yoksa o sürümü yayınlar (ilk yayın 0.0.8), varsa patch'i bir artırır.
2. Sürümü `mobile/app.json` (versionCode dahil), `mobile/package.json`, `desktop/package.json` içine işler ve `[skip ci]` ile commit'ler.
3. Android APK ve Windows kurulum EXE'sini derler (`UclerMakina-v<sürüm>.apk`, `UclerMakina-Setup-<sürüm>.exe`, `latest.yml`).
4. `v<sürüm>` GitHub Release'i oluşturur.

Uygulamalar kendini günceller: masaüstü `electron-updater` ile (yeni sürüm bildirimi → indir → yeniden başlat),
Android uygulaması açılışta son Release'i denetler ve APK indirme bağlantısını gösterir.
El ile sürüm: Actions > "Derle ve Yayınla" > Run workflow > `bump` (`minor`, `major` veya `0.1.0`).

### GitHub Secrets (Settings > Secrets and variables > Actions)

| Secret | Açıklama |
|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Proje URL'si ve **anon** anahtar (service_role asla) |

APK imzası derleme sırasında otomatik yapılır (`expo prebuild` şablonundaki sabit anahtarla, referans projedeki gibi);
ek secret gerekmez ve her sürüm bir öncekinin üzerine kurulur. İsterseniz kendi anahtarınızı
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` secret'larıyla verebilirsiniz (isteğe bağlı).
iOS `.ipa` GitHub Actions ile üretilmez (Apple Developer hesabı gerekir); `mobile/README.md` içindeki EAS adımlarını kullanın.
