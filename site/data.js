/*
 * Site içeriği burada. HTML'e dokunmadan duyuru ve etkinlik ekleyebilirsiniz.
 *
 * DUYURU alanları:
 *   tag      : Küçük etiket rozeti
 *   title    : Başlık
 *   text     : Açıklama metni
 *   image    : (opsiyonel) 16:9 (örn. 1920x1080) görsel yolu. Yatay vitrinde solda görsel, sağda metin yer alır.
 *   alt      : Görselin alternatif metni (ekran okuyucular ve görsel yüklenmezse için)
 *   link     : (opsiyonel) Tıklanınca gidilecek adres
 *   linkText : (opsiyonel) Bağlantı rozetinin yazısı
 *
 * ETKİNLİK alanları:
 *   date          : "YYYY-AA-GG" ya da "YYYY-AA-GGTSS:DD" (örn. "2026-12-15T19:00")
 *   title, game, place : metin
 *   link          : (opsiyonel) kayıt/bilgi bağlantısı
 *   clubOrganized : (opsiyonel, boolean) true ise etkinlik Schema.org Event JSON-LD çıktısına eklenir
 *   endDate       : (opsiyonel) bitiş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", JSON-LD)
 *   isFree        : (opsiyonel, boolean) true ise ücretsiz katılım bilgisi (JSON-LD offers) eklenir
 *   image         : (opsiyonel) etkinlik görsel yolu veya tam URL (JSON-LD; boşsa varsayılan görsel kullanılır)
 *   Etkinlik listesi boşsa "Etkinlikler" bölümü ve menü bağlantısı gizlenir.
 *
 * DÖNEMSEL TEMA (SEASONAL_THEME) — Ana site ve Player Pass (/pass) için ortak:
 *   "auto"       : Takvime göre otomatik çalışır.
 *                  1. Öncelik (Her zaman ezer): 10 Kasım, 29 Ekim (28-30 Eki),
 *                     19 Mayıs (18-20 May), 23 Nisan (22-24 Nis), 30 Ağustos (29-31 Ağu)
 *                  2. Öncelik: Kış (1 Ara–7 Oca), Bahar/Sakura (21 Mar–15 Nis),
 *                     Yaz (21 Haz–31 Ağu, 29-31 Ağu hariç),
 *                     Hoş Geldin Kampüs (15 Eyl–10 Eki),
 *                     Cadılar Bayramı (24 Eki–2 Kas, 28-30 Eki hariç),
 *                     Sonbahar (11 Eki–30 Kas, Cadılar Bayramı & 10 Kas hariç)
 *   "finals"     : Final Haftası modu (manuel; Milli Bayramlar yine önceliklidir)
 *   "tournament" : Büyük Turnuva / Şampiyonluk modu (manuel; Milli Bayramlar yine önceliklidir)
 *   "winter" / "sakura" / "spring" / "summer" / "autumn" / "campus" / "halloween" / "oct29" / "may19" / "apr23" / "aug30" / "nov10"
 *   "none"       : Tüm dönemsel temaları kapatır
 *   Not: Canlıda herhangi bir temayı test etmek için adresin sonuna ?theme=winter veya ?theme=oct29 ekleyebilirsiniz.
 */
const SEASONAL_THEME = "auto";

// Turnuva modu ("tournament") aktifken navbar altında akan bant metinleri (İstediğiniz etkinliğe göre düzenleyebilirsiniz)
const TOURNAMENT_TICKER = [
  "WORLDS",
  "VCT CHAMPIONS",
  "LEAGUE OF LEGENDS",
  "VALORANT",
  "TEAMFIGHT TACTICS",
  "ESOGÜ E-SPOR"
];

const ANNOUNCEMENTS = [
  {
    tag: "Kayıtlar Açık",
    title: "Aktif üye alımları başladı!",
    text: "Aramıza katılmak için kayıt formunu doldur.",
    image: "img/duyurular/kayit.webp",
    width: 1920,
    height: 1080,
    alt: "ESOGÜ E-Spor Kulübü aktif üye alımları başladı",
    link: "/kayit",
    linkText: "Forma Git"
  },
  {
    tag: "Turnuva",
    title: "Eskişehir'deki LoL Kafe Kupası Elemesi heyecanı MCY E-Spor'da başlıyor!",
    text: "Tüm Türkiye'de 32 kafede yapılacak LoL Kafe Kupası Elemeleri'nden biri 19 Aralık 2026 Cumartesi günü MCY E-Spor internet kafede olacak. Unutmadan yerini ayır, playoff'a katılma şansını kaçırma!",
    image: "img/duyurular/mcy-lol-kafe-elemesi.webp",
    width: 1920,
    height: 1080,
    alt: "Kafe Kupası MCY Espor Kafe Elemesi - 19 Aralık 11.00",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---mcy-espor",
    linkText: "Kayıt Ol"
  },
  {
    tag: "Turnuva",
    title: "Eskişehir'deki LoL Kafe Kupası Elemesi heyecanı LEO Game Center'da başlıyor!",
    text: "Tüm Türkiye'de 32 kafede yapılacak LoL Kafe Kupası Elemeleri'nden biri 20 Aralık 2026 Pazar günü LEO Game Center internet kafede olacak. Unutmadan yerini ayır, playoff'a katılma şansını kaçırma!",
    image: "img/duyurular/leo-lol-kafe-elemesi.webp",
    width: 1920,
    height: 1080,
    alt: "Kafe Kupası LEO Game Center Espor Kafe Elemesi - 20 Aralık 11.00",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---leo-game-center",
    linkText: "Kayıt Ol"
  }
];

const EVENTS = [
  {
    date: "2026-12-19T11:00",
    title: "Eskişehir - LoL Kafe Kupası Elemesi - MCY Espor",
    game: "League of Legends",
    gameCode: "lol",
    place: "MCY E-spor internet kafe",
    placeLink: "https://maps.app.goo.gl/2UEf1bvgTjZJKhNy7",
    prize: "Kafe Kupası Play-off Aşaması Katılım Hakkı + Kupa Bardak",
    status: "Kayıtlar Açık",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---mcy-espor",
    linkText: "Kayıt Ol"
  },
  {
    date: "2026-12-20T11:00",
    title: "Eskişehir - LoL Kafe Kupası Elemesi - LEO Game Center",
    game: "League of Legends",
    gameCode: "lol",
    place: "LEO Game Center internet kafe",
    placeLink: "https://maps.app.goo.gl/EYPMBnXbFPNNKyiSA",
    prize: "Kafe Kupası Play-off Aşaması Katılım Hakkı + Kupa Bardak",
    status: "Kayıtlar Açık",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---leo-game-center",
    linkText: "Kayıt Ol"
  }
];

const FAQS = [
  {
    q: "Kulübe katılmak için belirli bir rank veya seviye gerekiyor mu?",
    a: "Hayır. İster rekabetçi turnuvalarda mücadele etmek iste, ister haftalık topluluk lobilerinde keyifli vakit geçir; her seviyeden ESOGÜ öğrencisine kapımız açık."
  },
  {
    q: "Sadece Eskişehir Osmangazi Üniversitesi öğrencileri mi katılabilir?",
    a: "Resmi kulüp üyeliği ESOGÜ öğrencilerine yöneliktir. Ancak sesli iletişim kanalımızdaki topluluk sohbetlerine ve açık duyurularımıza oyun kültürünü paylaşan tüm arkadaşlarımız katılabilir."
  },
  {
    q: "LoL, VALORANT ve TFT dışında başka oyunlar da oynanıyor mu?",
    a: "Ana turnuva odağımız bu üç oyun olsa da sesli iletişim kanalımızda farklı oyunlar için de takım arkadaşları bulabilir, topluluk taleplerine göre düzenlenen özel etkinliklere katılabilirsin."
  },
  {
    q: "Oyuncu olmak dışında organizasyon, tasarım veya yayın ekibinde yer alabilir miyim?",
    a: "Kesinlikle! Yeni kurulan dinamik bir topluluk olarak grafik tasarım, sosyal medya, video kurgu, turnuva organizasyonu ve yayın alanlarında birlikte üretmek isteyen tüm arkadaşlarımızı bekliyoruz. Kayıt formunda ilgi alanını belirtmen yeterli."
  },
  {
    q: "Kulüp üyeliği ve etkinliklere katılım ücretli mi?",
    a: "Hayır, kulübümüze üyelik ve düzenlediğimiz topluluk etkinliklerine katılım tamamen ücretsizdir."
  }
];
