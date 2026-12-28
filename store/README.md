# Bitcycling — mağaza yayın paketi (store/)

Bu klasör Google Play ve App Store yayını için hazırlanan dosyaları içerir. Ana kontrol listesi ve kararlar: [`docs/STORE_RELEASE.md`](../docs/STORE_RELEASE.md).

| Yol | Ne işe yarar |
|---|---|
| `android/icon-512.png` | Play Console uygulama ikonu (512×512, 32-bit PNG, alfa kanallı, ≤1 MB). |
| `android/feature-graphic-1024x500.jpg` | Play öne çıkan görsel varsayılanı (TR). `feature-graphic-tr.jpg` / `feature-graphic-en.jpg` dil bazlı yüklemeler içindir (1024×500 JPEG, alfasız). |
| `android/screenshots/{tr,en}/01-home.jpg … 06-profile.jpg` | Play telefon ekran görüntüleri (6 adet × 2 dil), 1080×2400 (20:9). |
| `ios/screenshots/{tr,en}/01-home.jpg … 06-profile.jpg` | App Store 6.9" iPhone ekran görüntüleri (6 adet × 2 dil), 1320×2868. Uygulama iPhone-only olduğu için iPad görseli gerekmez. |
| `listing/{tr,en}.json` / `.md` | Mağaza adı, alt başlık, kısa/tam açıklama, anahtar kelimeler, URL'ler, sürüm notları. `.json` doğrulama kaynağıdır, `.md` okunabilir kopyadır. |
| `forms/google-data-safety.md` | Play Console Data Safety formu cevapları (demo + backend canlı senaryosu). |
| `forms/apple-app-privacy.md` | App Store Connect App Privacy cevapları (demo: "Data Not Collected") + yaş derecelendirmesi. |
| `forms/content-rating.md` | Play IARC ve Apple yaş derecelendirme anket cevapları. |
| `forms/review-notes.md` | App Review / Play inceleme notları, demo erişim adımları, TestFlight açıklaması. |
| `../privacy.html`, `../privacy-tr.html`, `../terms.html`, `../kvkk.html` | Yayımlanacak hukuki sayfa taslakları (EN gizlilik, TR gizlilik, TR+EN kullanım koşulları, KVKK aydınlatma). Hepsi **TASLAK** uyarısı ve doldurulacak yer tutucular içerir. |

## Yeniden üretme ve doğrulama

```bash
npm run store:assets     # ekran görüntüleri + öne çıkan görsel + 512 ikon (Playwright + sharp; 4173 portu boş olmalı)
npm run check:release    # imzalama, sürüm/SDK, görsel boyutları, metin sınırları, hukuki yer tutucular
```

Görseller mevcut **demo** arayüzünden üretilmiştir. Arayüz, iddialar veya para birimi metinleri değişirse ekran görüntülerini yeniden üretin. Linux'ta Playwright sistem kütüphaneleri eksikse: `npx playwright install --with-deps chromium`.

## Yayın öncesi mutlaka değiştirilecekler

1. `YOUR-DOMAIN`, `[ŞİRKET UNVANI]`, `[ADRES]`, `[E-POSTA]`, `[VERGİ DAİRESİ / VERGİ NO]`, `[MERSİS NO]`, `[KEP ADRESİ]`, `[UYGULANACAK HUKUK]`, `[YETKİLİ MAHKEME]`, `[ŞİRKET MERKEZİ]`, `[GÜNCELLEME TARİHİ]` ve İngilizce karşılıkları.
2. Hukuki sayfaları bir hukukçuya inceletin; **TASLAK** uyarılarını kaldırın; sayfaları herkese açık HTTPS adresinde yayımlayın.
3. `store/listing/*.json` içindeki URL ve e-posta alanlarını gerçek alan adınızla doldurun.
4. Demo iddiaları için `docs/STORE_RELEASE.md` bölüm 1'e bakın: sahte ödeme ekranı, "gerçek ürün/ödeme" ve doğrulama iddiaları arayüzden kaldırıldı; ekran görüntüleri güncel arayüzden üretildi.
