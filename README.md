# ESOGÜ E-Spor Kulübü — Resmi Web Sitesi

[![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel&logoColor=white)](https://esoguespor.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://github.com/ESOGU-E-Spor-Kulubu/esoguespor-website)
[![Tech Stack](https://img.shields.io/badge/stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-orange)](https://github.com/ESOGU-E-Spor-Kulubu/esoguespor-website)
[![License: MIT](https://img.shields.io/badge/License-MIT%20%2B%20Brand%20Reserved-blue.svg)](LICENSE)

Eskişehir Osmangazi Üniversitesi E-Spor Kulübü'nün resmi web sitesi. **League of Legends**, **VALORANT** ve **Teamfight Tactics** odaklı rekabetçi oyuncu topluluğumuzu, turnuvalarımızı, duyurularımızı ve kurumsal iş birliklerimizi tek bir modern merkezde buluşturur.

Ağır framework'ler veya derleme (build) bağımlılıkları yerine; **saf HTML5, modern CSS3 ve Vanilla ES6+ JavaScript** mimarisiyle, en yüksek performans ve erişilebilirlik standartlarında geliştirilmiştir. [Vercel](https://vercel.com/) üzerinde statik olarak yayınlanır: **[esoguespor.org](https://esoguespor.org/)**

> Kulüp yönetimi değişirken ya da bir hesaba erişim gerektiğinde önce **[DEVIR.md](DEVIR.md)** dosyasına bakın.

---

## ✨ Öne Çıkan Özellikler

### 🎨 Tasarım
- **Sahne:** İlk ekranda kulübün amblemi, sahne ışıkları altında üç boyutlu çizilir ve imlece göre hafifçe döner (`scene.js`, WebGL; kütüphane yok). WebGL yoksa aynı amblemin görseli görünür. Yavaş bilgisayarda sahne önce çözünürlüğünü düşürür, yetmezse hareketsiz tek kareye geçer.
- **Renkler:** Koyu lacivert zemin (`#0d1127`) ve tonları, teal (`#69c5c3`) ve turuncu (`#F4A261`). Açık görünüm lacivertin açık tonlarını kullanır.
- **3B butonlar:** Basınca çöken katmanlı butonlar (`.btn-3d`).
- **Bölümler:** Ana sayfada bölümler sunum gibi ekrana oturur; oyun listesi ve ekip metinleri dokununca açılır.
- **Dönemsel temalar:** Kış, final haftası, bahar, yeni dönem, Cadılar Bayramı, millî bayramlar ve 10 Kasım tarihine göre kendiliğinden gelir, sonra temasız görünüme döner.
- **Hareket:** Sayfa altındaki "Sahne hareketini durdur" düğmesi ve cihazın "hareketi azalt" ayarı gözetilir.

### 🔤 Tipografi
Tüm yazı tipleri yereldir (`.woff2`): başlık, menü ve butonlarda `Archivo` 800, metinlerde `Plus Jakarta Sans`, yalnızca Player Pass kartında `Space Mono`.

### 🚀 SEO, Güvenlik & Performans
- **Sıfır Bağımlılık (Zero Dependencies):** Paket yöneticisi (`npm`/`yarn`) veya `node_modules` yok. Sunucu fonksiyonları da yalnızca Node.js'in yerleşik modüllerini kullanır (Upstash'e REST ile bağlanılır).
- **Sosyal Medya & SEO:** Open Graph (`og:image`, `og:title`), Twitter Card (`summary_large_image`), `sitemap.xml`, `robots.txt` ve Schema.org JSON-LD arama motoru yapısal verisi.
- **Güvenlik Başlıkları:** `vercel.json` içindeki `headers` bölümüyle CSP (satır içi betik/stil yok), HSTS, X-Frame-Options, Referrer-Policy ve statik dosya önbellekleme.
- **Otomatik Sürümleme:** CSS/JS dosyaları 1 yıl önbelleklenir; `?v=` değerlerini commit sırasında `scripts/bump-versions.js` (pre-commit hook'u) dosya içeriğinden üretir. Yeni bilgisayarda bir kez `git config core.hooksPath .githooks` çalıştırın. Ayrıntı: [DEVIR.md](DEVIR.md).
- **Erişilebilirlik (a11y):** Ekran okuyucu etiketleri (`aria-*`), atlama bağlantısı (`skip to content`) ve tam klavye kontrolü.

---

## 📁 Proje Yapısı

```
.
├── vercel.json         # Vercel dağıtım, güvenlik başlıkları ve yönlendirme ayarları
├── .gitignore          # Beyaz liste: yalnızca site/, api/, scripts/, partials/ ve ana belgeler repoya girer
├── README.md           # Proje dokümantasyonu
├── DEVIR.md            # Servisler, gizli değerlerin yeri, dönem takvimi ve yönetim devri
├── LICENSE             # Telif ve lisans bilgileri
├── .githooks/
│   └── pre-commit      # Commit öncesi temaları ve ortak blokları yazar (build-themes.js, sync-partials.js), ?v= sürümlerini günceller (bump-versions.js)
├── api/
│   ├── pass.js         # Player Pass doğrulama API'si (hash'li PIN, QR doğrulama, deneme sınırı)
│   ├── whatsapp.js     # /whatsapp → WHATSAPP_URL yönlendirmesi
│   └── sesli-kanal.js  # /sesli-kanal → VOICE_CHANNEL_URL yönlendirmesi
├── partials/           # Ortak bloklar: ikonlar, üst menü, telefon menüsü, iletişim penceresi, alt bilgi (yayınlanmaz)
├── scripts/
│   ├── player-pass-apps-script.gs  # Google E-Tablo'daki Apps Script'in kaynağı (gizli değer içermez)
│   ├── generate-qr-set.js          # Baskı için logolu QR seti üreteci (yerelde çalışır)
│   ├── serve.js                    # Yerel sunucu: vercel.json'daki adresleri ve güvenlik başlıklarını uygular
│   ├── build-themes.js             # site/themes.css dosyasını üretir (temalara özel ekler: themes-extra.css)
│   ├── sync-partials.js            # partials/ bloklarını sayfalara yazar
│   └── bump-versions.js            # CSS/JS ?v= değerlerini dosya içeriğinden üretir
└── site/               # Canlıya çıkan üretim dizini
    ├── index.html      # Ana sayfa
    ├── hakkimizda.html, sponsorlar.html, etkinlikler.html, linkler.html, kvkk.html
    ├── pass.html       # Dijital Player Pass (pass.js, qr.js; düzen pass.css, kart pass-card.css)
    ├── data.js         # Duyurular, etkinlikler, SSS, asistan yanıtları, işletmeler, katılım bağlantıları
    ├── theme-boot.js   # Dönem teması takvimi ve açık/koyu görünüm (final tarihleri burada)
    ├── scene.js        # Üç boyutlu amblem ve sahne
    ├── themes.js       # Kar, ışık gibi dönem süsleri
    ├── script.js       # Ortak arayüz: menü, iletişim penceresi, duyurular, oyun listesi
    ├── pages.js        # İç sayfalar: işletme filtreleri, takvim, SSS
    ├── assistant.js    # Tarayıcıda çalışan, sunucuya veri göndermeyen Kulüp Asistanı
    ├── tokens.css      # Yazı tipleri ve temel kurallar
    ├── style.css       # Ana sayfa ve ortak bileşenler (pages.css: iç sayfalar)
    ├── themes.css      # Üretilir, elle düzenlenmez (scripts/build-themes.js)
    ├── 404.html        # Özel 404 sayfası
    ├── robots.txt      # Arama motoru indeksleme rehberi
    ├── sitemap.xml     # Site haritası
    ├── fonts/          # Yerel font dosyaları (.woff2)
    └── img/            # Optimize görseller (marka/, sahne/, duyurular/, ikonlar/, sponsors/)
```

---

## 💻 Yerelde Çalıştırma

Node.js yeterlidir, kurulum gerekmez:

```bash
node scripts/serve.js
```

Ardından `http://localhost:8765` adresini açın. Bu sunucu kısa adresleri (`/hakkimizda`) ve canlıdaki güvenlik başlıklarını da uygular. Sayfaları çift tıklayarak ya da başka bir basit sunucuyla açarsanız stiller ve bağlantılar çalışmaz. `/api/` adresleri yerelde yoktur; Player Pass'te bunun yerine örnek kart düğmeleri görünür.

Bir temayı görmek için adresin sonuna `?theme=winter`, temasız görünüm için `?theme=none`, belirli bir gün için `?gun=2027-04-23` ekleyin.

---

## ✍️ İçerik Nasıl Güncellenir?

Duyurular ve etkinlikler tek bir merkezden, `site/data.js` dosyasından yönetilir. **HTML koduna dokunmanıza gerek yoktur.**

### Yeni Duyuru Eklemek (`ANNOUNCEMENTS`)

`site/data.js` dosyasındaki diziye yeni bir nesne eklemeniz yeterlidir:

```javascript
{
  name: "Üye kaydı",                           // Kaydırma çubuğundaki kısa ad
  title: "Üye ol, indirim kartın gelsin",      // Kısa başlık (en fazla 30–35 harf)
  text: "Player Pass {isletme} işletmede {indirim} indirim sağlar.", // {isletme} ve {indirim} işletme listesinden dolar
  visual: "member",                            // Hazır görsel: "member" (kart) | "team" (ışıklar) | "finals" (kitaplar)
  // image: "img/duyurular/kayit.webp",        // Hazır görsel yerine kendi görseliniz (WebP, 16:9); alt zorunlu
  // alt: "Görselin açıklaması",
  link: "https://forms.gle/...",
  linkText: "Üye Ol",
  // startDate: "2027-02-01", endDate: "2027-02-15" // (opsiyonel) yayın aralığı, bu günler dahil
}
```

> **Görsel İpucu:** Kendi görselinizi `site/img/duyurular/` klasörüne ekleyin. Dosya adında boşluk ve Türkçe karakter kullanmayın.

### Yeni Etkinlik Eklemek (`EVENTS`)

```javascript
{
  date: "2027-03-15T19:00",
  title: "Kampüs İçi VALORANT Turnuvası",
  game: "VALORANT",
  gameCode: "val",            // lol | val | tft | gen (takvim rengi ve filtresi)
  place: "Sesli İletişim Kanalı",
  link: "/sesli-kanal",
  clubOrganized: true         // Sadece kulübün kendi düzenlediği etkinliklerde; arama motorlarına Event olarak bildirilir
  // organizer: "optimi.gg"   // Partner etkinliğinde kartta "Düzenleyen: ..." satırı çıkar
}
```

*Not: Takvim ayrı bir sayfadadır (`/etkinlikler`, `site/etkinlikler.html`) ve her zaman görünür; ana sayfada yalnızca yaklaşan etkinlik varken butonların altında tek satırlık "Sıradaki etkinlik" bağlantısı çıkar. Tarihi geçen etkinlikler silinmek zorunda değildir: "Geçmiş Etkinlikler" başlığı altında, kayıt butonu olmadan ve "Etkinlik Sayfası" bağlantısıyla gösterilir. Yaklaşan etkinlik yoksa sayfa bunu kısaca söyler. Alanların tamamı `site/data.js` içindeki açıklamada yer alır.*

### Asistanın Yanıtları (`KNOWLEDGE`)

Sağ alttaki Kulüp Asistanı, `site/data.js` sonundaki `KNOWLEDGE` listesinden yanıt verir. Yeni bir soru eklemek için ilgili konuya bir nesne ekleyin:

```javascript
{
  q: ["Kulüp odası hangi gün açık?", "odaya ne zaman gelebilirim"], // İlki başlık olur, ötekiler aynı sorunun farklı soruluşları
  keys: ["oda açık"],                                              // (opsiyonel) Bu sözcüklerin hepsi geçerse yanıt öne çıkar
  a: "Yanıt metni.",
  links: ["takvim", "eposta"]                                       // (opsiyonel) Yanıtın altındaki düğmeler
}
```

*Not: Yanıtlar "siz" diliyle ve resmi bir üslupla yazılır. İşletme, etkinlik ve duyuru yanıtları ilgili listelerden kendiliğinden güncellenir. Bir bilgi netleşince ("henüz açıklamadık" yazan yanıtlar) buradan değiştirin. Alanların tamamı dosyadaki açıklamada yer alır.*

### Katılım Bağlantıları ve Yönetim Kurulu

- `MEMBER_SIGNUP_URL`: Üye kaydı formu hazır olduğunda adresini buraya yazın. Boş kaldığı sürece "Üye Ol" form butonları gizlenir ve yerine "yakında" notu görünür.
- `TEAM_APPLY_URL`: Ekip başvuru formu (varsayılan `/kayit`).
- `MEETING_URL`: İş birliği görüşmesi için Google Takvim randevu sayfası. Boşsa "Görüşme Saati Seç" butonları gizlenir.
- `BOARD`: Hakkımızda sayfasındaki Yönetim Kurulu bölümü. Liste boşken bölüm gizlidir. Fotoğraf ve isim eklemeden önce kişilerin yazılı onayını alın.

---

## 🚀 Canlıya Alma (Vercel Deployment)

Depo doğrudan Vercel CI/CD hattına bağlıdır. `main` dalına push edilen her commit saniyeler içinde otomatik olarak yayınlanır:

```bash
git add site/ README.md
git commit -m "feat: yeni duyuru ve etkinlikler eklendi"
git push origin main
```

**Vercel Dağıtım Parametreleri (`vercel.json`):**
- **Production branch:** `main`
- **Output directory:** `site`
- **Bağlantı Yönlendirmeleri:** `/whatsapp` (`WHATSAPP_URL`) ve `/sesli-kanal` (`VOICE_CHANNEL_URL`) hedefleri Vercel Environment Variables'ta tutulur. Amaç bağlantıyı koda yazmadan tek yerden değiştirebilmektir; adresi açan herkes davet bağlantısına ulaşır, yani bu bağlantılar gizli değildir. Davet bağlantısı sızarsa WhatsApp'tan sıfırlayıp yeni adresi Vercel'e yazın.

**Player Pass API'si (`api/pass.js`) ortam değişkenleri:**

| Değişken | Gerekli mi | Açıklama |
|---|---|---|
| `PASS_SHEET_CSV_URL` | Evet | Apps Script web uygulamasının `/exec` adresi (önerilen) ya da eski kurulumda **yalnızca "API" sekmesinin** "Web'de yayınla" CSV adresi. Sayfa1 asla yayınlanmaz. |
| `PASS_SHEET_KEY` | Önerilir | Tanımlıysa API sekmesi Apps Script web uygulamasından bu anahtarla (istek gövdesinde) okunur ve tablo herkese açık yayınlanmaz. Kurulum: `DEVIR.md` §2. |
| `PASS_PIN_PEPPER` | Evet | PIN hash'i ve oturum anahtarları için uzun rastgele gizli değer. Apps Script'teki `PASS_PIN_PEPPER` ile birebir aynı olmalı. Değiştirilirse tüm PIN'ler ve kayıtlı cihaz oturumları geçersiz olur. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Önerilir | Hatalı deneme sınırlarını kalıcı tutar (aynı IP'den aynı koda 24 saatte 10, tüm IP'lerden aynı koda 24 saatte 100 hatalı PIN; IP başına 10 dakikada 20 hata). Tanımlı değilse sunucu belleğine düşer. Vercel KV adları (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) da kabul edilir. Paket gerekmez, REST ile çağrılır. |
| `PASS_ALLOW_PLAIN_PIN` | Hayır | Tüm kartlar yeni sisteme geçince `0` yapın; düz PIN sütunu artık kabul edilmez. |

API, tabloda düz PIN, düz token veya tam öğrenci numarası beklemez: `TokenHash`, `PinHash` (`h1:` + HMAC-SHA256), `VerifyToken` ve maskeli öğrenci numarası okur. Eski formatlı tablolar (düz `Token` / `PIN` sütunları) geçiş süresince çalışmaya devam eder. İşletme QR'ı yalnızca `VerifyToken` taşır ve doğrulama yanıtında giriş anahtarı, üye kodu veya tam öğrenci numarası yer almaz.

---

## 📚 Kullanılan Kaynaklar

- **Yazı Tipleri:**
  - [Archivo](https://fonts.google.com/specimen/Archivo) (Omnibus-Type)
  - [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) (Tokotype)
  - [Space Mono](https://fonts.google.com/specimen/Space+Mono) (Colophon Foundry)
  - Lisans metinleri `site/fonts/` içinde: üç font da SIL Open Font License 1.1 (`*-OFL.txt`). Font dosyaları bu
    lisansa tabidir; depodaki MIT lisansı fontları kapsamaz. Depo herkese açık olduğu için yalnızca açık lisanslı
    (OFL) font eklenmelidir: Fontshare/ITF gibi "yeniden dağıtılamaz" lisanslı fontlar repoya konmaz.
- **İkonlar:** [Lucide Icons](https://lucide.dev/) (ISC Lisansı)
- **Oyun Markaları:** League of Legends, VALORANT ve Teamfight Tactics, Riot Games, Inc. şirketinin tescilli ticari markalarıdır.

---

## 📄 Lisans & Telif Hakları

- **Kaynak Kodlar:** Kaynak kod altyapısı [MIT Lisansı](LICENSE) kapsamında korunmaktadır.
- **Marka & Medya:** ESOGÜ E-Spor Kulübü logosu, üniversiteye ait isimler, görsel tasarımlar ve metin içerikleri ESOGÜ E-Spor Kulübü'ne aittir; izinsiz kopyalanamaz ve ticari amaçla kullanılamaz.

---

## 📬 İletişim & Topluluk

- **Resmi E-Posta:** [iletisim@esoguespor.org](mailto:iletisim@esoguespor.org)
- **Instagram:** [@esogu_espor](https://www.instagram.com/esogu_espor/)
- **LinkedIn:** [ESOGÜ E-Spor Kulübü](https://www.linkedin.com/company/esoguespor/)
- **Üniversite:** Eskişehir Osmangazi Üniversitesi (ESOGÜ), Eskişehir / Türkiye
