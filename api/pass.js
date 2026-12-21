/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass Doğrulama API'si (Vercel Serverless)
 *
 * İki güvenli doğrulama modunu destekler (POST JSON gövdesi):
 *   1. Özel Token ile:   POST /api/pass  { "token": "<TOKEN>" }              (Tek tık link & Kafe QR doğrulama)
 *   2. Kod + PIN ile:    POST /api/pass  { "code": "ESOGU-042", "pin": "4821" }  (Yedek manuel giriş)
 *
 * Desteklenen Google E-Tablo sütunları:
 *   - Üye Kodu (zorunlu, örn: ESOGU-042)
 *   - Ad Soyad    (zorunlu)
 *   - Öğrenci No  (opsiyonel)
 *   - Statü    (Aktif Üye | Takım Oyuncusu | Yönetim Kurulu)
 *   - Dönem    (örn: 2026-2027)
 *   - Durum    (AKTİF | PASİF)
 *   - Token    (21 karakterlik gizli kod — link ve QR doğrulama için)
 *   - PIN      (4 haneli gizli PIN — yedek manuel giriş için)
 */

const crypto = require("crypto");

const CACHE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const RATE_LIMIT_WINDOW_MS = 3 * 60 * 1000;
const RATE_LIMIT_MAX_IP = 12;
const RATE_LIMIT_MAX_CODE = 5;
const RATE_LIMIT_MAX_ENTRIES = 2000;
const MAX_BODY_BYTES = 8192;
const SHEET_CACHE_TTL_MS = 45_000;

const failedAttempts = new Map();
let cachedRows = null;
let fetchedAt = 0;
let inFlightPromise = null;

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

function timingSafeStringEqual(a, b) {
  const strA = String(a || "");
  const strB = String(b || "");
  if (!strA || !strB) return false;
  const hashA = crypto.createHash("sha256").update(strA, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(strB, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getClientIp(req) {
  const headers = req && req.headers ? req.headers : {};
  const vercelForwarded = headers["x-vercel-forwarded-for"];
  if (typeof vercelForwarded === "string" && vercelForwarded.trim()) {
    return vercelForwarded.split(",")[0].trim().slice(0, 64);
  }
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  const remote = req && req.socket && req.socket.remoteAddress;
  return typeof remote === "string" && remote ? remote.slice(0, 64) : "unknown";
}

function pruneRateLimits(now) {
  if (failedAttempts.size <= RATE_LIMIT_MAX_ENTRIES) return;
  for (const [key, entry] of failedAttempts) {
    if (entry.resetAt <= now) {
      failedAttempts.delete(key);
    }
  }
  if (failedAttempts.size > RATE_LIMIT_MAX_ENTRIES) {
    const overflow = failedAttempts.size - RATE_LIMIT_MAX_ENTRIES;
    let removed = 0;
    for (const key of failedAttempts.keys()) {
      failedAttempts.delete(key);
      removed++;
      if (removed >= overflow) break;
    }
  }
}

function getRateLimitRetryAfter(key, maxAttempts, now) {
  const entry = failedAttempts.get(key);
  if (!entry) return 0;
  if (entry.resetAt <= now) {
    failedAttempts.delete(key);
    return 0;
  }
  if (entry.count >= maxAttempts) {
    return Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  }
  return 0;
}

function recordFailedAttempt(key, now) {
  pruneRateLimits(now);
  const existing = failedAttempts.get(key);
  if (!existing || existing.resetAt <= now) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

function clearFailedAttempt(key) {
  if (key) failedAttempts.delete(key);
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body) && !Array.isArray(req.body)) {
      return { ok: true, body: req.body };
    }
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body);
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      return { ok: false, statusCode: 413 };
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { ok: true, body: parsed };
      }
      return { ok: false, statusCode: 400 };
    } catch {
      return { ok: false, statusCode: 400 };
    }
  }

  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        finish({ ok: false, statusCode: 413 });
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        finish({ ok: false, statusCode: 400 });
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          finish({ ok: true, body: parsed });
        } else {
          finish({ ok: false, statusCode: 400 });
        }
      } catch {
        finish({ ok: false, statusCode: 400 });
      }
    });
    req.on("error", () => finish({ ok: false, statusCode: 400 }));
  });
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

function isHtmlDocument(text) {
  const head = String(text || "")
    .replace(/^\uFEFF/, "")
    .trimStart()
    .slice(0, 256)
    .toLowerCase();
  return (
    head.startsWith("<!doctype html") ||
    head.startsWith("<html") ||
    head.startsWith("<head") ||
    head.startsWith("<body") ||
    head.startsWith("<script")
  );
}

async function getSheetRows(sheetUrl) {
  const now = Date.now();
  if (cachedRows && now - fetchedAt < SHEET_CACHE_TTL_MS) {
    return cachedRows;
  }
  if (inFlightPromise) {
    return inFlightPromise;
  }

  const promise = (async () => {
    const response = await fetch(appendCacheBuster(sheetUrl), {
      headers: {
        "User-Agent": "ESOGU-Espor-PlayerPass/1.2",
        Accept: "text/csv,text/plain,*/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
    });

    if (!response.ok) {
      throw new Error(`Sheet HTTP ${response.status}`);
    }

    const contentType = String(response.headers.get("content-type") || "").toLowerCase();
    const csvText = await response.text();
    if (contentType.includes("text/html") || isHtmlDocument(csvText)) {
      throw new Error("Upstream returned HTML instead of CSV");
    }

    const rows = parseCsv(csvText);
    cachedRows = rows;
    fetchedAt = Date.now();
    return rows;
  })();

  inFlightPromise = promise;
  try {
    return await promise;
  } finally {
    if (inFlightPromise === promise) {
      inFlightPromise = null;
    }
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
    return;
  }

  const sheetUrl = process.env.PASS_SHEET_CSV_URL;
  if (!sheetUrl) {
    sendJson(res, 503, {
      ok: false,
      error: "NOT_CONFIGURED",
      message: "Player Pass doğrulama servisi şu an yapılandırılmadı.",
    });
    return;
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    sendJson(res, parsedBody.statusCode, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu veya doğrulama linki girin.",
    });
    return;
  }

  const body = parsedBody.body;
  const rawTokenOrId =
    typeof body.token === "string"
      ? body.token.trim()
      : typeof body.id === "string"
        ? body.id.trim()
        : typeof body.t === "string"
          ? body.t.trim()
          : "";
  const rawCode = typeof body.code === "string" ? body.code.trim() : "";
  const rawPin = typeof body.pin === "string" ? body.pin.trim() : "";

  const isPinLogin = Boolean(rawCode && rawPin);
  const isTokenLogin = !isPinLogin && Boolean(rawTokenOrId);

  if (
    (!isPinLogin && !isTokenLogin) ||
    rawTokenOrId.length > 64 ||
    rawCode.length > 64 ||
    rawPin.length > 16
  ) {
    sendJson(res, 400, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu + 4 haneli PIN veya doğrulama linki girin.",
    });
    return;
  }

  const now = Date.now();
  const ipKey = "ip:" + getClientIp(req);
  const codeNormKey = isPinLogin ? normalizeKey(rawCode) : "";
  const codeKey = codeNormKey ? "code:" + codeNormKey : "";

  const retryAfter = Math.max(
    getRateLimitRetryAfter(ipKey, RATE_LIMIT_MAX_IP, now),
    codeKey ? getRateLimitRetryAfter(codeKey, RATE_LIMIT_MAX_CODE, now) : 0
  );
  if (retryAfter > 0) {
    res.setHeader("Retry-After", String(retryAfter));
    sendJson(res, 429, {
      ok: false,
      error: "RATE_LIMITED",
      retryAfter,
      message: "Çok fazla hatalı deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.",
    });
    return;
  }

  let rows;
  try {
    rows = await getSheetRows(sheetUrl);
  } catch {
    sendJson(res, 502, {
      ok: false,
      error: "UPSTREAM_ERROR",
      message: "Üye doğrulama servisine şu an ulaşılamıyor. Lütfen tekrar deneyin.",
    });
    return;
  }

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
  const colStudentNo = findColumnIndex(headers, [
    "ogrencino",
    "ogrencinumarasi",
    "ogrencinumaraniz",
    "ogrno",
    "okulno",
    "okulnumarasi",
    "studentno",
    "studentid",
    "studentnumber",
    "numara",
    "no",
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
      message: "Üye doğrulama servisinde geçici bir yapılandırma sorunu oluştu. Lütfen daha sonra tekrar deneyin.",
    });
    return;
  }

  const queryNorm = isPinLogin ? rawCode.toLocaleUpperCase("tr-TR") : "";
  const queryKey = isPinLogin ? normalizeKey(rawCode) : "";
  let match = null;
  let matchedToken = "";

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowCode = (r[colCode] || "").trim();
    if (!rowCode) continue;

    const rawRowToken = colToken !== -1 ? (r[colToken] || "").trim() : "";
    const rowToken = isPlaceholderValue(rawRowToken) ? "" : rawRowToken;
    const rawRowPin = colPin !== -1 ? (r[colPin] || "").trim() : "";
    const rowPin = isPlaceholderValue(rawRowPin) ? "" : rawRowPin;

    // Fail-closed: Hem Token hem PIN boşsa kimlik doğrulamasız erişime kesinlikle düşme
    if (!rowToken && !rowPin) continue;

    if (isPinLogin) {
      // Mod 2: Üye Kodu + 4 Haneli PIN sabit-zamanlı eşleştirmesi
      const codeMatches =
        rowCode.toLocaleUpperCase("tr-TR") === queryNorm ||
        normalizeKey(rowCode) === queryKey;
      if (codeMatches) {
        if (rowPin && timingSafeStringEqual(rowPin, rawPin)) {
          match = r;
          matchedToken = rowToken;
        }
        break;
      }
    } else if (rowToken && !match) {
      // Mod 1: Gizli Token ile tam (yalnızca .trim()) sabit-zamanlı eşleştirme
      if (timingSafeStringEqual(rowToken, rawTokenOrId)) {
        match = r;
        matchedToken = rowToken;
      }
    }
  }

  if (!match) {
    const failNow = Date.now();
    recordFailedAttempt(ipKey, failNow);
    if (codeKey) recordFailedAttempt(codeKey, failNow);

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
    });
    return;
  }

  clearFailedAttempt(codeKey);

  const statuText = colStatusRole !== -1 ? (match[colStatusRole] || "").trim() : "Aktif Üye";
  const { tier, label } = resolveTier(statuText);
  const active = colActive !== -1 ? isStatusActive(match[colActive]) : false;
  const rawStudentNo = colStudentNo !== -1 ? (match[colStudentNo] || "").trim() : "";
  const studentNo = isPlaceholderValue(rawStudentNo) ? "" : rawStudentNo;

  sendJson(res, 200, {
    ok: true,
    verifiedAt: new Date().toISOString(),
    passToken: matchedToken,
    member: {
      code: (match[colCode] || "").trim(),
      name: (match[colName] || "").trim(),
      studentNo,
      role: label,
      tier,
      term: colTerm !== -1 && match[colTerm] ? match[colTerm].trim() : "2026–2027",
      active,
      statusText: active ? "AKTİF" : "PASİF",
    },
  });
};
