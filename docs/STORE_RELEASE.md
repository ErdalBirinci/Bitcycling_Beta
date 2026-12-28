# Bitcycling — Google Play ve App Store yayın paketi

Tarih: 27 Aralık 2026 · Sürüm: 1.0.0 (Android versionCode 1, iOS build 1) · Paket: `app.bitcycling.mobile`
İlgili dosyalar: [`store/`](../store/README.md) · [`scripts/check-release.mjs`](../scripts/check-release.mjs) · [`scripts/store-assets.mjs`](../scripts/store-assets.mjs)

## 1. Net karar: gerçek backend olmadan demo sürümle yayınlanabilir mi?

**Kısa cevap: Mevcut haliyle public mağazalarda (Google Play üretim / App Store) yayınlanamaz.** Test için Google Play kapalı test ve Apple TestFlight kullanılabilir. Public "demo" listelemesi ancak uygulamadaki yanıltıcı iddialar ve sahte ödeme kaldırıldıktan sonra düşünülebilir; App Store'da yine yüksek ret riski vardır.

### Neden mevcut haliyle olmaz?

| Konu | Bugünkü durum | İlgili kural |
|---|---|---|
| Demo / beta | Uygulama yerel demo: sunucu hesabı yok, demo kodu `240519`, sahte kimlik doğrulama | Apple 2.2: demo, beta ve deneme sürümleri App Store'da yer almaz; TestFlight kullanılmalı |
| Sahte ödeme | Düzeltildi: demo arayüzünde ödeme ekranı, kart/PayPal alanı ve 1 € ücret metni yok; kayıt 4. adımı "Demo access — no payment" diyor | Apple 2.1 / 3.1.1 (gerçek ücret IAP gerektirir), Google Deceptive Behavior / Misleading Claims |
| Gerçek ürün ve ödeme iddiası | Düzeltildi: "≈ € değerinde" kaldırıldı; market, cüzdan ve transfer ekranları "demo/simülasyon" etiketli, teslimat ve gerçek değer yok | Apple 2.3.1 (gizli özellik / yanıltıcı açıklama), Google Deceptive Behavior |
| Kimlik doğrulama | Düzeltildi: "Identity verified" yerine "Demo profile · not verified"; avatar ve demo 2FA açıkça demo olarak etiketli | Google Misleading Claims, Apple 2.3.1 |
| Backend | Hesap, sipariş, teslimat ve gerçek bakiye sunucusu yok | Ürün vaadi karşılanmıyor |

Kaynaklar: [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (özellikle 2.1, 2.2, 2.3.1, 3.1.1, 5.1.1) · [Google Play Deceptive Behavior](https://support.google.com/googleplay/android-developer/answer/17006354) · [Google Play Metadata](https://support.google.com/googleplay/android-developer/answer/9898842).

### Seçenekler

| Seçenek | Uygun mu? | Yapılması gerekenler |
|---|---|---|
| **A. Google Play internal/closed testing + Apple TestFlight** (önerilen) | **Evet, bugün yapılabilir** | TestFlight dış testi ilk build için Beta App Review'dan geçer; beta açıklamasında demo olduğu yazılmalı; test karşılığı ödeme/hediye verilmemeli. Play kapalı testte 12+ test kullanıcısı ve 14 gün şartı yeni kişisel hesaplar için geçerlidir; kurumsal hesaplarda farklı olabilir. Play notları: `store/forms/review-notes.md`. |
| **B. Public mağazada "demo" listelemesi (backend yok, ücret yok)** | **Şartlı; App Store riski yüksek** | Aşağıdaki "Public demo için zorunlu düzeltmeler" tamamlanmalı. Google'da dürüst demo açıklamasıyla kabul şansı daha yüksektir. Apple 2.2 ve 4.2 nedeniyle reddedebilir; garanti yok. |
| **C. Public üretim (gerçek ürün/ödül/ödeme)** | **Hayır, backend olmadan olmaz** | Gerçek hesap + kimlik doğrulama, sipariş/teslimat veya gerçek ödül altyapısı, gerçek ödeme için Apple IAP / Google Play Billing, hesap silme, güncel Data Safety/App Privacy ve hukuki metinler. |

### Public demo (Seçenek B) için zorunlu düzeltmeler

1. **Sahte ödemeyi kaldır (yapıldı):** 1 € ekranı, kart/PayPal seçenekleri ve "€1 paid" ifadesi demo build'den kaldırıldı; kayıt 4. adımı ödeme almadan "Demo access — no payment" diyor.
2. **Gerçek kazanç iddialarını kaldır (yapıldı):** "gerçek ürünlere çevir", "≈ € değerinde", "In-store value", "payout" ifadeleri "sanal demo puanı" diliyle değiştirildi; market/cüzdan/transfer ekranları "demo/simülasyon" etiketli.
3. **Kimlik doğrulamayı düzelt (yapıldı):** "Identity verified" yerine "Demo profile · not verified" yazıyor; özçekim yerine isteğe bağlı demo avatarı, sabit 2FA kodu açıkça "demo" olarak etiketli.
4. **İlk açılışta demo bildirimi:** "Bu bir demodur; gerçek ödeme, ürün veya ödül yoktur" ekranı/banner'ı ekle; mağaza adında "Demo" kalsın.
5. **Mağaza formları:** `store/forms/` içindeki "No data collected / Data Not Collected" cevapları, içerik derecelendirmesi ve inceleme notları.
6. **Hukuki sayfalar:** yer tutucuları doldur, hukukçu incelemesi yap, herkese açık HTTPS adresinde yayımla.
7. **Görselleri yenile:** arayüz düzeltildikten sonra `npm run store:assets` ile ekran görüntülerini yeniden üret; eski "11,00 € değerinde" görüntüsü mağazada kullanılmamalı.

> Not: 1–4. adımlar uygulandı (4: ilk açılış tanıtımının ilk adımı artık “Bu bir demo — gerçek ödeme, ürün veya ödül yok”) ve ekran görüntüleri v6 arayüzüyle `npm run store:assets` ile yeniden üretildi. Kalan adımlar (5–6: mağaza formlarının son kontrolü, hukuki sayfa yer tutucuları) public listelemeden önce tamamlanmalıdır.

## 2. Paket durumu (özet)

| Alan | Durum | Dosya / komut |
|---|---|---|
| Android release imzalama | **Hazır iskelet; anahtar bekliyor** | `android/app/build.gradle`, `android/key.properties.example` |
| iOS imzalama | **Ekip ID'si ve macOS/Xcode bekliyor** | `ios/App/App.xcodeproj/project.pbxproj` |
| Mağaza görselleri | **Hazır (v6 arayüzü; `npm run store:assets` ile yenilendi)** | `store/android/*`, `store/ios/screenshots/*` |
| Mağaza açıklamaları (TR/EN) | **Hazır; URL/e-posta yer tutuculu** | `store/listing/{tr,en}.json` ve `.md` |
| Data Safety / App Privacy / yaş derecelendirme | **Hazır** | `store/forms/*.md` |
| Hukuki sayfa taslakları | **Hazır taslak; yer tutucu + hukukçu incelemesi bekliyor** | `privacy.html`, `privacy-tr.html`, `terms.html`, `kvkk.html` |
| Uygulama içi gizlilik bağlantısı | **Eklendi** (Profil → Privacy policy → `privacy.html`) | `index.html`, `i18n.js`, `styles.css` |
| Gerçek AAB / IPA | **Yok** | `npm run check:release` |
| Debug APK (`releases/bitcycling-debug.apk`) | **Hazır; v6 arayüzüyle yeniden derlendi** (7.141.250 B, SHA-256 `679faf28…8b06`) | `npm run android:apk` |
| Public yayın kararı | **Seçenek A önerilir; B şartlı; C backend ister** | Bu belge |

Durum kontrolü: `npm run check:release` (0 = hazır, 2 = yalnızca sahip işlemleri bekliyor, 1 = yapılandırma/depo eksiği).

### v6 arayüz ve akış yenilemesi (mağaza notları için)

- **Görsel:** alt menü taşması giderildi; üst çubuk küçük telefonlara sığar ve kalıcı **DEMO** etiketi taşır;
  ana sayfada günlük hedef satırı (`Günlük hedef 25 km · 12.6 km kaldı`); sürüş düğmeleri ölçümlerin altında;
  pazar şeridi kompakt, ürün kartlarında tek fiyat düğmesi (`Al · 14.00 BTCYC` / `Detay · 14.00 BTCYC`);
  cüzdanda “gerçek değer” hücresi yok; profilde Ayarlar üstte, güvenlik/cihazlar “Demo ayrıntıları” altında.
- **Akış:** ilk açılışta demo bildirimi; GPS otomatik duraklatma; 36 km/s uyarı ve 40 km/s ihlal için
  titreşim + kısa ses; kişisel rekorlar ve sürüşte en yüksek hız; paylaşım kartında rota önizlemesi;
  elle QR kodu girme, günlük QR sayacı ve taranan kodlar geçmişi; şenlik detay penceresi;
  kilitli rozetlerde ilerleme; günlük sürüş hatırlatması; tema (Sistem/Açık/Koyu), yazı boyutu (Standart/Büyük),
  yüksek karşıtlık ve mesafe birimi (km/mil).
- **Mağaza metni/inceleme notu:** yeni özellikler (km/mil, yazı boyutu, yüksek karşıtlık, elle etkinlik kodu,
  QR geçmişi, sürüş hatırlatması) listede ve inceleme notlarında istenirse `store/listing/*.json` ve
  `store/forms/review-notes.md` güncellenmeli; mevcut metinler bu yenilemeden sonra da geçerlidir.
- **Debug APK:** `releases/bitcycling-debug.apk` v6 arayüzüyle yeniden derlendi (7.141.250 B, SHA-256
  `679faf280f39010c05bfa3470795f5d1257fae41d2769c8b98021feedfdf8b06`); APK içindeki `index.html`/`app.js`
  yeni arayüzü içeriyor. Web değişikliğinden sonra `npm run android:apk` ile yeniden derlenip aynı dosya üzerine
  kopyalanmalıdır. Mağaza ekran görüntüleri de v6 arayüzüyle yenilendi.

## 3. Android release imzalama ve AAB

Mevcut yapılandırma:
- `android/app/build.gradle` → `signingConfigs.release` değerleri `android/key.properties` dosyasından okur (dosya repoda yok, `.gitignore` kapsamında).
- `key.properties` yoksa debug derlemeleri çalışır; `bundleRelease` / `assembleRelease` anında anlaşılır hata verir.
- Bu paket hazırlanırken **hiçbir anahtar/parola oluşturulmadı veya repoya yazılmadı**.

Adımlar (sahip yapar):

```bash
# 1) Yükleme anahtarını repo DIŞINDA oluştur ve yedekle (parolayı güvenli yerde sakla)
keytool -genkeypair -v -keystore ~/keys/bitcycling-upload.jks -alias bitcycling-upload \
  -keyalg RSA -keysize 4096 -validity 10000

# 2) Şablonu kopyala ve doldur (bu dosya commit edilmez)
cp android/key.properties.example android/key.properties
# storeFile=/tam/yol/bitcycling-upload.jks, storePassword, keyAlias, keyPassword

# 3) Kontrol ve release AAB
npm run check:release
cd android && ./gradlew bundleRelease
# Çıktı: android/app/build/outputs/bundle/release/app-release.aab
jarsigner -verify -verbose -certs app/build/outputs/bundle/release/app-release.aab
```

- Play Console'da **Play App Signing** açık olmalı; yüklediğin anahtar "upload key" olur. Upload key kaybolursa Play Console üzerinden sıfırlanabilir; yine de yedekle.
- AAB'yi `releases/` altına kopyalayacaksan adı `bitcycling-1.0.0-release.aab` olsun (`.gitignore` AAB'yi dışlar; `check:release` bu adı da tanır).
- Yeni uygulamalarda Play, AAB ve targetSdk ≥ 36 ister; projede targetSdk 37, minSdk 26'dır.
- Android 15+ 16 KB sayfa boyutu: Play, hedef API 35+ uygulamalarda 16 KB uyumluluğu ister. Capacitor 9.2.1'in yerel kütüphaneleriyle uyumluluğu AAB üretildikten sonra Play Console "App bundle explorer" / ön yayın raporu ve `bundletool` + `zipalign -c -P 16 -v 4` ile doğrulanmalı. Bu makinede AAB üretilemediği için **doğrulanmadı**.
- Sürüm artışı: her Play yüklemesinde `versionCode` artırılmalı (`android/app/build.gradle`).

## 4. iOS imzalama, TestFlight ve App Store

Bu makine Linux olduğu için Archive/IPA üretilemez ve imzalama doğrulanamaz. macOS + Xcode + Apple Developer Program üyeliği gerekir.

- Proje: `ios/App/App.xcodeproj` (Capacitor 9 Swift Package Manager). Önce `npm run ios:sync` çalıştır.
- Xcode → App hedefi → Signing & Capabilities: **Automatically manage signing** açık; **Team** seç (projede `DEVELOPMENT_TEAM` boş). `app.bitcycling.mobile` Bundle ID'si Apple Developer hesabında kayıtlı olmalı.
- Cihaz desteği: `TARGETED_DEVICE_FAMILY = 1` yapıldı (yalnızca iPhone). iPad ekran görüntüsü gerekmez; iPhone uygulamaları iPad'de uyumluluk modunda çalışabilir. iPad desteği istenirse bu değeri `"1,2"` yapıp 13" iPad ekran görüntüsü ekleyin.
- Sürüm: `MARKETING_VERSION 1.0.0`, `CURRENT_PROJECT_VERSION 1`; her TestFlight yüklemesinde build numarasını artır.
- Privacy manifest: `ios/App/App/PrivacyInfo.xcprivacy` mevcut; demo için "veri toplanmıyor" ile uyumlu.
- Archive: Xcode → Product → Archive → Distribute App → TestFlight / App Store Connect. İlk dış TestFlight build'i Beta App Review'dan geçer.
- App Store Connect kaydı: ad `Bitcycling: Ride Demo` (veya public üretimde farklı), birincil dil, Bundle ID, SKU; App Privacy → **Data Not Collected**; Yaş Derecelendirmesi → tüm cevaplar "Yok"; fiyat: Ücretsiz (demo).
- App Review Information: `store/forms/review-notes.md` (iletişim alanlarını doldur; demo adımları hazır). İnceleme notlarında sahte €1 ekranının gerçek ödeme olmadığı açıkça yazılı; yine de public incelemeden önce kaldırılması önerilir.
- 6.9" ekran görüntüleri: `store/ios/screenshots/{tr,en}/` (1320×2868, 6 adet); 3–10 görsel yeterli. En yüksek çözünürlüklü iPhone boyutu sağlandığında diğer iPhone boyutları için ayrıca görsel istenmez.

## 5. Mağaza görselleri ve metinleri

### Görseller (`npm run store:assets` ile üretildi)

| Mağaza | Varlık | Boyut / kural | Dosya |
|---|---|---|---|
| Google Play | Uygulama ikonu | 512×512, 32-bit PNG, alfa kanallı, ≤1 MB | `store/android/icon-512.png` (32 KB) |
| Google Play | Öne çıkan görsel | 1024×500 JPEG/24-bit PNG, alfa yok | `store/android/feature-graphic-1024x500.jpg` (TR varsayılan), `feature-graphic-tr.jpg`, `feature-graphic-en.jpg` |
| Google Play | Telefon ekran görüntüleri | 2–8 adet; 1080×2400 (20:9), 16:9–20:9 aralığı | `store/android/screenshots/{tr,en}/01-home.jpg … 06-profile.jpg` |
| App Store | iPhone 6.9" ekran görüntüleri | Zorunlu Dynamic Island boyutu 1320×2868; 3–10 adet | `store/ios/screenshots/{tr,en}/01-home.jpg … 06-profile.jpg` |
| App Store | Uygulama ikonu | 1024×1024 PNG, alfa yok | `assets/icon-only.png` (mevcut App Store ikonu) |
| App Store | iPad | Gerekmez (iPhone-only) | — |

- Ekran görüntüleri gerçek uygulama arayüzünden (demo verisi, TR ve EN) alınmıştır: Ana sayfa, Sürüş (simülasyon + rota), Market, Etkinlikler, Cüzdan, Profil.
- Play 20:9'u kabul etmezse `scripts/store-assets.mjs` içindeki Android viewport'u `360×640` (DPR 3 → 1080×1920) yapıp yeniden üretin.
- Ekran görüntüleri mağaza metinleriyle çelişmemelidir. Public demo/production öncesi 1. bölümdeki düzeltmeleri yapıp `npm run store:assets` ile yenileyin.

### Metinler

Kaynak: `store/listing/tr.json` ve `store/listing/en.json`; okunabilir kopya: aynı adlı `.md`. `npm run check:release` sınırları doğrular.

| Alan | Sınır | TR (karakter) | EN (karakter) |
|---|---|---|---|
| Uygulama adı (Play başlık / App Store adı) | 30 | `Bitcycling: Sürüş Demo` (22) | `Bitcycling: Ride Demo` (21) |
| App Store alt başlık | 30 | 28 | 20 |
| Play kısa açıklama | 80 | 76 | 67 |
| App Store tanıtım metni | 170 | 75 | 75 |
| App Store anahtar kelimeler | 100 | 63 | 64 |
| Tam açıklama | 4000 | 1895 | 1876 |
| Sürüm notları | 500 | 115 | 113 |

- Kategori: Health & Fitness (App Store ikincil: Lifestyle).
- Kullanılacak URL'ler: TR gizlilik `https://YOUR-DOMAIN/privacy-tr.html`, EN gizlilik `https://YOUR-DOMAIN/privacy.html`, koşullar `https://YOUR-DOMAIN/terms.html`, destek `https://YOUR-DOMAIN/` ve `destek@YOUR-DOMAIN` / `support@YOUR-DOMAIN`. Bunlar yer tutucudur; public HTTPS alan adı seçilip sayfalar yayımlanınca doldurulmalıdır.
- Mağaza metinleri bilinçli olarak **demo** dilindedir: gerçek para/ürün/teslimat olmadığı açıkça yazılır. Backend gelince metinler yeniden yazılmalıdır ("gerçek ürün" iddiası ancak o zaman kullanılabilir).

## 6. Formlar

| Form | Dosya | Demo cevabı |
|---|---|---|
| Google Play Data Safety | `store/forms/google-data-safety.md` | Veri toplanmıyor/paylaşılmıyor; yalnızca OSM harita karosu istekleri (HTTPS). Backend canlı tablosu dahil. |
| Apple App Privacy | `store/forms/apple-app-privacy.md` | "Data Not Collected"; izleme yok; SDK yok. Backend canlı tablosu dahil. |
| Yaş derecelendirme (IARC + Apple) | `store/forms/content-rating.md` | En düşük seviye beklenir (Play: Everyone / PEGI 3; Apple: mevcut en düşük kademe, örn. 4+). Kesin sonuç konsolda onaylanır. |
| İnceleme notları ve demo erişimi | `store/forms/review-notes.md` | `Explore with demo data` veya `alex@bitcycling.app` + demo kodu `240519`; TestFlight açıklaması; Play kapalı test notu. |

Dikkat:
- **OpenStreetMap:** Tek üçüncü taraf ağ isteği `tile.openstreetmap.org`'dur; IP adresi ve karo koordinatları kısa süreliğine OSM Vakfı'na gider. Formlar bunu "toplanmıyor" olarak değerlendirir. Hukuk/uyum ekibi bunu "paylaşılan yaklaşık konum" sayarsa, public yayından önce sözleşmeli bir karo sağlayıcısına geçin veya ilgili veri türünü işaretleyin. Public OSM karo sunucuları yoğun üretim trafiği için uygun değildir.
- **Apple 2.2:** Demo sürümün TestFlight'a uygun olduğunu, public App Store için uygun olmadığını unutmayın.
- **Hesap silme:** Gerçek hesap eklenirse Apple 5.1.1(v) ve Play veri silme politikası için uygulama içi hesap silme gerekir. Demo'da sunucu hesabı yoktur; "Demo verisini sıfırla" yerel veriyi siler.

## 7. Hukuki sayfa taslakları

Dosyalar (hepsi CSP meta içerir, script içermez; `npm run build:www` ile pakete dahil edilir):

| Sayfa | Dosya | Dil | İçerik |
|---|---|---|---|
| Gizlilik Politikası | `privacy.html` | EN | Demo bildirimi, yerel veriler, izinler, ağ istekleri/OSM, isteğe bağlı backend, çocuklar, haklar/veri sorumlusu, iletişim. |
| Gizlilik Politikası | `privacy-tr.html` | TR | İngilizce sürümün Türkçesi; KVKK metnine bağlantı. |
| Kullanım Koşulları | `terms.html` | TR + EN | Demo niteliği, BTCYC'nin sanal olması, uygunluk (16+), kabul edilebilir kullanım, izinler/OSM, fikri mülkiyet, sağlık/güvenlik, sorumluluk sınırı, uygulanacak hukuk, Apple/Google mağaza notu. |
| KVKK Aydınlatma Metni | `kvkk.html` | TR | Veri sorumlusu, demo açıklaması, veri kategorileri/amaçlar/hukuki sebepler, aktarım, saklama/güvenlik, m.11 hakları, başvuru yolu. |

- **TASLAKTIR; hukuki danışmanlık değildir.** `[ŞİRKET UNVANI]`, `[ADRES]`, `[E-POSTA]`, `[VERGİ DAİRESİ / VERGİ NO]`, `[MERSİS NO]`, `[KEP ADRESİ]`, `[UYGULANACAK HUKUK]`, `[YETKİLİ MAHKEME]`, `[ŞİRKET MERKEZİ]`, `[GÜNCELLEME TARİHİ]` ve İngilizce karşılıkları doldurulmalı; bir hukukçu incelemeli; taslak uyarıları kaldırılmalıdır.
- Sayfalar herkese açık bir HTTPS alan adında yayımlanmalı; mağaza konsollarındaki gizlilik URL'si bu adres olmalıdır. Uygulama içinde Profil → **Privacy policy** bağlantısı paketlenmiş `privacy.html` sayfasını açar; gizlilik sayfasındaki bağlantılarla TR/EN/koşullar/KVKK sayfalarına geçilir.
- **1 € ücret ve cayma/iptal notu:** Mevcut demodda ödeme alınmaz, iade konusu yoktur. Gerçek ücret alınmaya başlanırsa: (a) dijital erişim için Apple IAP / Google Play Billing zorunludur (Apple 3.1.1); (b) tüketici mevzuatı kapsamında mesafeli sözleşme, cayma hakkı, iade ve ön bilgilendirme yükümlülükleri ayrıca düzenlenmelidir; (c) koşullar, gizlilik metni ve veri envanteri güncellenmelidir. Bu taslaklarda gerçek ödeme/ürün dönemi için hükümler henüz yoktur.
- Sayfaların son güncelleme tarihi 27 Aralık 2026'dır; içerik değişince güncelleyin.

## 8. Gizlilik ve depo hijyeni

- Repoda izlenen anahtar/sertifika yok: `npm run check:release` bunu doğrular. `.gitignore` artık `key.properties`, `*.p8`, `*.aab`, `*.apk` (debug APK hariç) dosyalarını da dışlar.
- `android/key.properties`, yükleme anahtarı, App Store Connect API anahtarı (`.p8`), dağıtım sertifikası/provisioning dosyaları ve Play servis hesabı JSON'u repoya veya sohbete yazılmamalıdır. Gerekirse Freebuff proje sırları (Settings → Project settings → Secrets) kullanılmalıdır.
- `npm run check:release` hiçbir sır oluşturmaz, sır değerlerini yazdırmaz; yalnızca varlık ve yapılandırma kontrolü yapar.

## 9. Önerilen gönderim sırası

1. `docs/STORE_RELEASE.md` bölüm 1'deki kararı ver: A (test) mi, B (public demo) mi, C (backend sonrası üretim) mi?
2. Public yol seçildiyse demo düzeltmelerini uygula (sahte ödeme, gerçek ürün/ödeme ve doğrulama iddiaları, demo bildirimi); `npm run store:assets` ile görselleri yenile.
3. Hukuki sayfaları doldur, hukukçuya incele, herkese açık HTTPS'te yayımla; `store/listing/*.json` URL ve e-postalarını güncelle.
4. Android: anahtarını oluştur, `android/key.properties` doldur, `bundleRelease` ile AAB üret, imzayı doğrula. iOS: macOS'ta ekibi seç, Archive → TestFlight / App Store Connect.
5. Play Console: uygulama kaydı, Data Safety, içerik derecelendirmesi, hedef kitle 16+, mağaza kaydı (metin + görseller), App access notları. Önce internal/closed testing.
6. App Store Connect: App Privacy "Data Not Collected", yaş derecelendirmesi, 6.9" görseller, App Review Information. Önce TestFlight.
7. `npm run check:release` çıktısı 0 olmadan üretim incelemesine gönderme.

## 10. Bu çalışmada doğrulananlar ve doğrulanamayanlar

Doğrulandı:
- `npm run check:release` ile imzalama yapılandırması, `.gitignore`, sürüm/SDK, görsel dosyaları ve boyutları (sharp ile okundu), metin karakter sınırları, hukuki sayfaların varlığı/CSP'si ve kalan yer tutucular.
- `npm run store:assets` ile 24 ekran görüntüsü (1080×2400 ve 1320×2868), 3 öne çıkan görsel (1024×500) ve 512×512 alfa PNG ikon **v6 arayüzüyle** üretildi; bazı görseller gözle kontrol edildi.
- Testler: `npm test` 98 PASS / 0 FAIL (statik i18n 8 PASS), `node test-i18n.js` 33 PASS / 0 FAIL (0 eksik çeviri), `node test-smoke.js` 34 PASS / 0 FAIL; yeni akışlar (hedef satırı, mil birimi, elle QR + geçmiş, şenlik detayı, rozet ilerlemesi, ayarlar, hatırlatma) Chromium'da denendi, konsol hatası yok.

Doğrulanamadı / bu makinede yapılamadı:
- Debug APK, v6 arayüzüyle yeniden derlendi ve içeriği doğrulandı; bu makinede gerçek cihaza/emülatöre kurulup açılmadı.
- Gerçek telefon testi (gerçek kamera, GPS otomatik duraklatma, titreşim/ses uyarıları).
- Release AAB derlemesi ve imza doğrulaması (yükleme anahtarı yok; oluşturulmadı).
- iOS Archive/IPA, imzalama, TestFlight yüklemesi (macOS + Xcode + Apple Developer ekibi yok).
- 16 KB sayfa boyutu uyumu (AAB/APK üretilmeden ölçülemez).
- Play Console / App Store Connect'te gerçek form gönderimi, gerçek mağaza incelemesi, ekran görüntülerinin cihazda mağaza önizlemesi.
- Hukuki metinlerin hukukçu incelemesi; gerçek şirket/iletişim bilgileri; alan adı ve HTTPS yayını.
