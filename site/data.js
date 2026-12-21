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
 *   startDate: (opsiyonel) Yayına giriş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", dahil)
 *   endDate  : (opsiyonel) Yayından kalkış tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", gün sonuna kadar dahil)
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
 *                  2. Öncelik: Final Haftası (4–15 Oca 2027, Kış temasını ezer),
 *                     Kış (1 Ara–7 Oca), Bahar/Sakura (21 Mar–15 Nis),
 *                     Yaz (21 Haz–31 Ağu, 29-31 Ağu hariç),
 *                     Hoş Geldin Kampüs (15 Eyl–10 Eki),
 *                     Cadılar Bayramı (24 Eki–2 Kas, 28-30 Eki hariç),
 *                     Sonbahar (11 Eki–30 Kas, Cadılar Bayramı & 10 Kas hariç)
 *   "finals"     : Final Haftası modu (4–15 Oca 2027 otomatik; diğer zamanlar manuel, Milli Bayramlar önceliklidir)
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
    title: "Aktif Üye Alımları Açık",
    text: "League of Legends, VALORANT ve Teamfight Tactics turnuvalarımızda mücadele etmek veya topluluk etkinliklerimize katılmak için kayıt formunu doldur.",
    image: "img/duyurular/kayit.webp",
    width: 1920,
    height: 1080,
    alt: "ESOGÜ E-Spor Kulübü aktif üye alımları açık",
    link: "/kayit",
    linkText: "Kayıt Formu"
  },
  {
    tag: "Final Haftası",
    title: "Final Haftasında Başarılar — Bahar Sezonu Geliyor",
    text: "Tüm ESOGÜ öğrencilerine final sınavlarında başarılar! Sınavlar biter bitmez LoL, VALORANT ve TFT kulüp etkinlikleriyle geri dönüyoruz; duyurular için WhatsApp topluluğumuzda yerini al.",
    image: "img/duyurular/genelduyuru.webp",
    width: 1920,
    height: 1080,
    alt: "ESOGÜ E-Spor Kulübü Final Haftası Başarı Mesajı ve Bahar Sezonu Ön Duyurusu",
    link: "/whatsapp",
    linkText: "WhatsApp Topluluğu",
    startDate: "2027-01-04",
    endDate: "2027-01-15"
  }
];

const EVENTS = [];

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
