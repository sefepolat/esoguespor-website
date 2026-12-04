/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass Doğrulama API'si (Vercel Serverless)
 *
 * Google E-Tablo (Web'de Yayınla -> CSV) bağlantısını yalnızca sunucu tarafında
 * okur (PASS_SHEET_CSV_URL env değişkeni). İstemciye asla tüm üye listesini vermez;
 * yalnızca sorgulanan tek üyenin halka açık kart bilgilerini döndürür.
 *
 * Desteklenen tablo sütunları (başlık sırası veya büyük/küçük harf fark etmez):
 *   - UyeKodu  (zorunlu, örn: ESOGU-042)
 *   - AdSoyad  (zorunlu, örn: Kadir Yılmaz)
 *   - Nickname (opsiyonel, örn: KadirGG)
 *   - Statu    (Aktif Üye | Takım Oyuncusu | Yönetim Kurulu)
 *   - Donem    (örn: 2026-2027)
 *   - Durum    (AKTİF | PASİF)
 *   - Token    (opsiyonel: doldurulursa kart yalnızca bu gizli kodla açılır)
 */

const CACHE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  for (const [k, v] of Object.entries(CACHE_HEADERS)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

/**
 * Türkçe karakterleri ve boşluk/noktalama işaretlerini normalize eder.
 * Başlık eşleştirmesi ve durum kontrolü için kullanılır.
 */
function normalizeKey(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "") // UTF-8 BOM temizliği
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * RFC 4180 uyumlu hafif CSV ayrıştırıcı (virgül veya noktalı virgül otomatik algılama).
 */
function detectDelimiter(text) {
  const firstLine = (text.split(/\r?\n/, 1)[0] || "");
  const commas = (firstLine.match(/,/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  return semis > commas ? ";" : ",";
}

function parseCsv(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function isPlaceholderToken(rawToken) {
  const norm = normalizeKey(rawToken);
  if (!norm) return true;
  return (
    norm === "opsiyonel" ||
    norm === "yok" ||
    norm === "bos" ||
    norm === "none" ||
    norm === "null" ||
    norm === "na" ||
    norm === "optional"
  );
}

function findColumnIndex(headers, candidates) {
  for (const candidate of candidates) {
    const idx = headers.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

function resolveTier(statuRaw) {
  const norm = normalizeKey(statuRaw);
  if (
    norm.includes("yonetim") ||
    norm.includes("baskan") ||
    norm.includes("board") ||
    norm.includes("kurul")
  ) {
    return { tier: "board", label: statuRaw || "Yönetim Kurulu" };
  }
  if (
    norm.includes("takim") ||
    norm.includes("oyuncu") ||
    norm.includes("roster") ||
    norm.includes("atakimi") ||
    norm.includes("player")
  ) {
    return { tier: "player", label: statuRaw || "Takım Oyuncusu" };
  }
  return { tier: "member", label: statuRaw || "Aktif Üye" };
}

function isStatusActive(statusRaw) {
  const norm = normalizeKey(statusRaw);
  if (!norm) return false;
  return (
    norm === "aktif" ||
    norm === "active" ||
    norm === "evet" ||
    norm === "gecerli" ||
    norm === "1" ||
    norm === "true" ||
    norm === "onayli"
  );
}

function appendCacheBuster(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.searchParams.set("_t", String(Date.now()));
    return u.toString();
  } catch {
    return rawUrl;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    sendJson(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
    return;
  }

  const sheetUrl = process.env.PASS_SHEET_CSV_URL;
  if (!sheetUrl) {
    sendJson(res, 503, {
      ok: false,
      error: "NOT_CONFIGURED",
      message: "Player Pass veri kaynağı (PASS_SHEET_CSV_URL) henüz yapılandırılmadı.",
    });
    return;
  }

  const reqUrl = new URL(req.url, "http://localhost");
  const rawQuery = (
    reqUrl.searchParams.get("id") ||
    reqUrl.searchParams.get("code") ||
    reqUrl.searchParams.get("t") ||
    ""
  ).trim();

  if (!rawQuery || rawQuery.length > 64) {
    sendJson(res, 400, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu girin.",
    });
    return;
  }

  let csvText;
  try {
    const response = await fetch(appendCacheBuster(sheetUrl), {
      headers: {
        "User-Agent": "ESOGU-Espor-PlayerPass/1.0",
        Accept: "text/csv,text/plain,*/*",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`Sheet HTTP ${response.status}`);
    }

    csvText = await response.text();
  } catch (err) {
    sendJson(res, 502, {
      ok: false,
      error: "UPSTREAM_ERROR",
      message: "Üye doğrulama servisine şu an ulaşılamıyor. Lütfen tekrar deneyin.",
    });
    return;
  }

  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    sendJson(res, 404, {
      ok: false,
      error: "NOT_FOUND",
      message: "Kayıtlı üye bulunamadı.",
    });
    return;
  }

  const headers = rows[0].map(normalizeKey);
  const colCode = findColumnIndex(headers, [
    "uyekodu",
    "uyeno",
    "kod",
    "code",
    "id",
    "passid",
  ]);
  const colToken = findColumnIndex(headers, [
    "token",
    "gizlikod",
    "dogrulamakodu",
    "secret",
  ]);
  const colName = findColumnIndex(headers, [
    "adsoyad",
    "isim",
    "ad",
    "name",
    "fullname",
  ]);
  const colNick = findColumnIndex(headers, [
    "nickname",
    "nick",
    "oyunnicki",
    "oyunicinnickname",
    "oyunicinickname",
    "ign",
    "tag",
  ]);
  const colStatusRole = findColumnIndex(headers, [
    "statu",
    "rol",
    "kademe",
    "role",
    "tier",
    "unvan",
  ]);
  const colTerm = findColumnIndex(headers, [
    "donem",
    "gecerlilik",
    "gecerlilikdonemi",
    "term",
    "sezon",
    "yil",
  ]);
  const colActive = findColumnIndex(headers, [
    "durum",
    "anlikdurum",
    "status",
    "aktif",
    "active",
  ]);

  if (colCode === -1 || colName === -1) {
    sendJson(res, 500, {
      ok: false,
      error: "INVALID_SHEET_SCHEMA",
      message: "Tablo başlıklarında en az 'UyeKodu' ve 'AdSoyad' sütunları bulunmalıdır.",
    });
    return;
  }

  const queryNorm = rawQuery.toLocaleUpperCase("tr-TR");
  const queryKey = normalizeKey(rawQuery);
  let match = null;
  let validRowCount = 0;
  let hasAnyToken = false;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowCode = (r[colCode] || "").trim();
    const rawRowToken = colToken !== -1 ? (r[colToken] || "").trim() : "";
    const rowToken = isPlaceholderToken(rawRowToken) ? "" : rawRowToken;

    if (!rowCode) continue;
    validRowCount++;
    if (rowToken) hasAnyToken = true;

    // Eğer satırda gerçek bir özel Token tanımlıysa yalnızca Token ile eşleşir.
    // Token boşsa (veya "(opsiyonel)" / "-" gibi yer tutucuysa) UyeKodu ile esnek eşleşir
    // (ESOGÜ-001 / ESOGU-001 / esogu001 farkını otomatik tolere eder).
    if (rowToken) {
      if (
        rowToken === rawQuery ||
        rowToken.toLocaleUpperCase("tr-TR") === queryNorm ||
        normalizeKey(rowToken) === queryKey
      ) {
        match = r;
        break;
      }
    } else if (
      rowCode.toLocaleUpperCase("tr-TR") === queryNorm ||
      normalizeKey(rowCode) === queryKey
    ) {
      match = r;
      break;
    }
  }

  if (!match) {
    sendJson(res, 404, {
      ok: false,
      error: "NOT_FOUND",
      message: "Bu koda ait bir Player Pass kaydı bulunamadı.",
      meta: {
        rowsLoaded: validRowCount,
        tokenModeDetected: hasAnyToken,
      },
    });
    return;
  }

  const statuText = colStatusRole !== -1 ? (match[colStatusRole] || "").trim() : "Aktif Üye";
  const { tier, label } = resolveTier(statuText);
  const active = colActive !== -1 ? isStatusActive(match[colActive]) : false;

  sendJson(res, 200, {
    ok: true,
    verifiedAt: new Date().toISOString(),
    member: {
      code: (match[colCode] || "").trim(),
      name: (match[colName] || "").trim(),
      nickname: colNick !== -1 ? (match[colNick] || "").trim() : "",
      role: label,
      tier,
      term: colTerm !== -1 && match[colTerm] ? match[colTerm].trim() : "2026–2027",
      active,
      statusText: active ? "AKTİF" : "PASİF",
    },
  });
};
