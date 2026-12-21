// "expo prebuild" sonrası android/app/build.gradle dosyasına release imzası ekler.
// Anahtar deposu bilgileri ortam değişkenlerinden okunur:
//   ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
// Bilgiler yoksa debug imzası kalır (uyarı verilir): her derlemede farklı imza olacağı için
// kullanıcılar yeni APK'yı eskisinin üzerine kuramaz. Sabit bir anahtar deposu kullanın.
import fs from 'node:fs';

const file = process.argv[2] || 'android/app/build.gradle';
let g = fs.readFileSync(file, 'utf8');
if (!process.env.ANDROID_KEYSTORE_PATH) {
  console.warn('UYARI: ANDROID_KEYSTORE_* tanımlı değil; APK debug anahtarıyla imzalanacak (güncelleme üzerine kurulumu çalışmaz).');
  process.exit(0);
}
if (g.includes('signingConfigs.release')) { console.log('İmza zaten ekli.'); process.exit(0); }

const release = `
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }`;
const a = g.replace(/signingConfigs\s*\{/, (m) => m + release);
if (a === g) { console.error('signingConfigs bloğu bulunamadı.'); process.exit(1); }
const b = a.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/, '$1signingConfig signingConfigs.release');
if (b === a) { console.error('release buildType bulunamadı.'); process.exit(1); }
fs.writeFileSync(file, b);
console.log('Release imzası eklendi.');
