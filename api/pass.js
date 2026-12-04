/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass Doğrulama API'si (Vercel Serverless)
 *
 * İki güvenli doğrulama modunu destekler:
 *   1. Özel Token ile:   GET /api/pass?id=<TOKEN>       (Tek tık link & Kafe QR doğrulama)
 *   2. Kod + PIN ile:    GET /api/pass?code=ESOGU-042&pin=4821  (Yedek manuel giriş)
 *
 * Desteklenen Google E-Tablo sütunları:
 *   - Üye Kodu (zorunlu, örn: ESOGU-042)
 *   - Ad Soyad (zorunlu)
 *   - Nickname (opsiyonel)
 *   - Statü    (Aktif Üye | Takım Oyuncusu | Yönetim Kurulu)
 *   - Dönem    (örn: 2026-2027)
 *   - Durum    (AKTİF | PASİF)
 *   - Token    (21 karakterlik gizli kod — link ve QR doğrulama için)
 *   - PIN      (4 haneli gizli PIN — yedek manuel giriş için)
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeKey(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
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

function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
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

function isPlaceholderValue(rawVal) {
  const norm = normalizeKey(rawVal);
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
  const rawTokenOrId = (
    reqUrl.searchParams.get("id") ||
    reqUrl.searchParams.get("t") ||
    ""
  ).trim();
  const rawCode = (reqUrl.searchParams.get("code") || "").trim();
  const rawPin = (reqUrl.searchParams.get("pin") || "").trim();

  const isPinLogin = Boolean(rawCode && rawPin);
  const lookupStr = isPinLogin ? rawCode : rawTokenOrId || rawCode;

  if (!lookupStr || lookupStr.length > 64 || rawPin.length > 16) {
    sendJson(res, 400, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu veya doğrulama linki girin.",
    });
    return;
  }

  let csvText;
  try {
    const response = await fetch(appendCacheBuster(sheetUrl), {
      headers: {
        "User-Agent": "ESOGU-Espor-PlayerPass/1.1",
        Accept: "text/csv,text/plain,*/*",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`Sheet HTTP ${response.status}`);
    }

    csvText = await response.text();
  } catch {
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
    "uyenumarasi",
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
  const colPin = findColumnIndex(headers, [
    "pin",
    "pinkodu",
    "pincode",
    "sifre",
    "parola",
    "passcode",
  ]);
  const colName = findColumnIndex(headers, [
    "adsoyad",
    "adisoyadi",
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
      message: "Tablo başlıklarında en az 'Üye Kodu' ve 'Ad Soyad' sütunları bulunmalıdır.",
    });
    return;
  }

  const queryNorm = lookupStr.toLocaleUpperCase("tr-TR");
  const queryKey = normalizeKey(lookupStr);
  let match = null;
  let matchedToken = "";
  let validRowCount = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowCode = (r[colCode] || "").trim();
    if (!rowCode) continue;
    validRowCount++;

    const rawRowToken = colToken !== -1 ? (r[colToken] || "").trim() : "";
    const rowToken = isPlaceholderValue(rawRowToken) ? "" : rawRowToken;
    const rawRowPin = colPin !== -1 ? (r[colPin] || "").trim() : "";
    const rowPin = isPlaceholderValue(rawRowPin) ? "" : rawRowPin;

    const codeMatches =
      rowCode.toLocaleUpperCase("tr-TR") === queryNorm ||
      normalizeKey(rowCode) === queryKey;

    if (isPinLogin) {
      // Mod 2: Üye Kodu + 4 Haneli PIN eşleştirmesi
      if (codeMatches) {
        if (rowPin && rowPin === rawPin) {
          match = r;
          matchedToken = rowToken || rowCode;
        }
        break;
      }
    } else if (rowToken) {
      // Mod 1: Gizli Token ile eşleştirme (UyeKodu tek başına kabul edilmez)
      if (
        rowToken === lookupStr ||
        rowToken.toLocaleUpperCase("tr-TR") === queryNorm ||
        normalizeKey(rowToken) === queryKey
      ) {
        match = r;
        matchedToken = rowToken;
        break;
      }
    } else if (!rowPin && codeMatches) {
      // Ne Token ne PIN tanımlıysa açık kod eşleştirmesi
      match = r;
      matchedToken = rowCode;
      break;
    }
  }

  if (!match) {
    if (isPinLogin) {
      // PIN denemelerinde hafif yavaşlatma (kaba kuvvet koruması)
      await sleep(350);
      sendJson(res, 401, {
        ok: false,
        error: "INVALID_CREDENTIALS",
        message: "Üye kodu veya 4 haneli PIN hatalı. Lütfen kontrol edip tekrar deneyin.",
      });
      return;
    }

    sendJson(res, 404, {
      ok: false,
      error: "NOT_FOUND",
      message: "Bu koda ait bir Player Pass kaydı bulunamadı. Üye Kodu + 4 haneli PIN ile giriş yapmayı deneyin.",
      meta: { rowsLoaded: validRowCount },
    });
    return;
  }

  const statuText = colStatusRole !== -1 ? (match[colStatusRole] || "").trim() : "Aktif Üye";
  const { tier, label } = resolveTier(statuText);
  const active = colActive !== -1 ? isStatusActive(match[colActive]) : false;

  sendJson(res, 200, {
    ok: true,
    verifiedAt: new Date().toISOString(),
    passToken: matchedToken,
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
