/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass İstemci Motoru
 * - Tek tık özel link (/pass/<TOKEN>) -> telefona (localStorage) otomatik kaydeder
 * - Yedek manuel giriş: Üye Kodu + 4 Haneli PIN -> telefona otomatik kaydeder
 * - İşletme QR doğrulama (?verify=1) -> cihaza kaydetmeden anlık doğrulama açar
 * - 3 kademe teması (Aktif Üye / Takım Oyuncusu / Yönetim Kurulu) + Anti-SS canlı saat & 3D tilt
 */
(function () {
  "use strict";

  const STORAGE_KEY = "esogu_player_pass_token_v1";

  const TIER_META = {
    member: {
      tagline: "OFFICIAL MEMBER PASS",
      sub: "ESOGÜ AKTİF ÜYE",
      icon:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    },
    player: {
      tagline: "OFFICIAL ROSTER PASS",
      sub: "ESOGÜ TAKIM OYUNCUSU",
      icon:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    },
    board: {
      tagline: "EXECUTIVE BOARD PASS",
      sub: "ESOGÜ YÖNETİM KURULU",
      icon:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z"/><path d="M4 21h16"/></svg>',
    },
  };

  // Yalnızca localhost / 127.0.0.1 tasarım önizlemesi için (canlı domain'de kapalı)
  const LOCAL_DEMOS = {
    member: {
      code: "ESOGU-042",
      name: "Emre Kaya",
      nickname: "KayaWave#TR1",
      role: "Aktif Üye",
      tier: "member",
      term: "2026–2027",
      active: true,
      statusText: "AKTİF",
    },
    player: {
      code: "ESOGU-011",
      name: "Mert Demir",
      nickname: "VortexAim#ESOGU",
      role: "Takım Oyuncusu",
      tier: "player",
      term: "2026–2027",
      active: true,
      statusText: "AKTİF",
    },
    board: {
      code: "ESOGU-001",
      name: "Kadir Yılmaz",
      nickname: "Commander#26",
      role: "Yönetim Kurulu",
      tier: "board",
      term: "2026–2027",
      active: true,
      statusText: "AKTİF",
    },
    passive: {
      code: "ESOGU-099",
      name: "Örnek Pasif Üye",
      nickname: "OfflineGG",
      role: "Aktif Üye",
      tier: "member",
      term: "2025–2026",
      active: false,
      statusText: "PASİF",
    },
  };

  const els = {
    localPreviewBar: document.getElementById("localPreviewBar"),
    viewLookup: document.getElementById("viewLookup"),
    viewLoading: document.getElementById("viewLoading"),
    viewError: document.getElementById("viewError"),
    viewCard: document.getElementById("viewCard"),
    lookupForm: document.getElementById("lookupForm"),
    lookupInput: document.getElementById("lookupInput"),
    lookupPin: document.getElementById("lookupPin"),
    lookupError: document.getElementById("lookupError"),
    lookupErrorTitle: document.getElementById("lookupErrorTitle"),
    lookupErrorDesc: document.getElementById("lookupErrorDesc"),
    errorTitle: document.getElementById("errorTitle"),
    errorDesc: document.getElementById("errorDesc"),
    errorRetryBtn: document.getElementById("errorRetryBtn"),
    verifyModePill: document.getElementById("verifyModePill"),
    verifyBanner: document.getElementById("verifyBanner"),
    verifyBannerText: document.getElementById("verifyBannerText"),
    bannerClock: document.getElementById("bannerClock"),
    passCard: document.getElementById("passCard"),
    cardHolo: document.getElementById("cardHolo"),
    passiveWatermark: document.getElementById("passiveWatermark"),
    tierTagline: document.getElementById("tierTagline"),
    tierIcon: document.getElementById("tierIcon"),
    memberRole: document.getElementById("memberRole"),
    memberName: document.getElementById("memberName"),
    memberNickWrap: document.getElementById("memberNickWrap"),
    memberNick: document.getElementById("memberNick"),
    memberTierSub: document.getElementById("memberTierSub"),
    memberCode: document.getElementById("memberCode"),
    memberTerm: document.getElementById("memberTerm"),
    memberStatus: document.getElementById("memberStatus"),
    liveDateTime: document.getElementById("liveDateTime"),
    qrBox: document.getElementById("qrBox"),
    cardActions: document.getElementById("cardActions"),
    refreshBtn: document.getElementById("refreshBtn"),
    copyLinkBtn: document.getElementById("copyLinkBtn"),
    copyLinkLabel: document.getElementById("copyLinkLabel"),
    deviceSessionRow: document.getElementById("deviceSessionRow"),
    forgetDeviceBtn: document.getElementById("forgetDeviceBtn"),
  };

  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const urlParams = new URLSearchParams(window.location.search);
  let isVerifyMode = urlParams.get("verify") === "1";
  let activePassToken = "";
  let clockTimer = null;

  function saveDeviceToken(token) {
    if (!token || isVerifyMode) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, token);
    } catch {
      // Gizli sekme veya depolama kısıtı varsa sessizce geç
    }
  }

  function loadDeviceToken() {
    try {
      return (window.localStorage.getItem(STORAGE_KEY) || "").trim();
    } catch {
      return "";
    }
  }

  function clearDeviceToken() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Sessizce geç
    }
  }

  function showOnly(targetEl) {
    const wasHidden = targetEl.hidden;
    els.viewLookup.hidden = true;
    els.viewLoading.hidden = true;
    els.viewError.hidden = true;
    els.viewCard.hidden = true;
    targetEl.hidden = false;
    if (wasHidden) {
      targetEl.classList.remove("pass-view-enter");
      void targetEl.offsetWidth;
      targetEl.classList.add("pass-view-enter");
    }
  }

  function extractTokenFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const paramToken = (
      params.get("id") ||
      params.get("t") ||
      params.get("code") ||
      ""
    ).trim();
    if (paramToken) return paramToken;

    const segments = window.location.pathname.split("/").filter(Boolean);
    if (segments.length >= 2 && segments[0].toLowerCase() === "pass") {
      try {
        return decodeURIComponent(segments[1]).trim();
      } catch {
        return segments[1].trim();
      }
    }
    return "";
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function updateLiveClocks() {
    const now = new Date();
    const dateStr =
      pad2(now.getDate()) +
      "." +
      pad2(now.getMonth() + 1) +
      "." +
      now.getFullYear();
    const timeStr =
      pad2(now.getHours()) +
      ":" +
      pad2(now.getMinutes()) +
      ":" +
      pad2(now.getSeconds());

    els.bannerClock.textContent = timeStr;
    els.liveDateTime.textContent = dateStr + " • " + timeStr;
  }

  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    updateLiveClocks();
    clockTimer = setInterval(updateLiveClocks, 500);
  }

  function buildMemberLink(token) {
    return window.location.origin + "/pass/" + encodeURIComponent(token);
  }

  function buildQrVerifyUrl(token) {
    return (
      window.location.origin +
      "/pass/" +
      encodeURIComponent(token) +
      "?verify=1"
    );
  }

  function renderMemberCard(member, passToken) {
    const tierKey = TIER_META[member.tier] ? member.tier : "member";
    const meta = TIER_META[tierKey];
    const isActive = Boolean(member.active);

    activePassToken = passToken || member.code;

    // İşletme doğrulama modu vs Üye kendi cihazı ayrımı
    els.verifyModePill.hidden = !isVerifyMode;
    els.copyLinkBtn.hidden = isVerifyMode;
    els.cardActions.classList.toggle("card-actions--single", isVerifyMode);
    els.deviceSessionRow.hidden = isVerifyMode || !loadDeviceToken();

    // Kademe ve aktiflik attribute'ları
    els.passCard.setAttribute("data-tier", tierKey);
    els.passCard.setAttribute("data-active", isActive ? "true" : "false");
    els.passiveWatermark.hidden = isActive;

    // Üst doğrulama şeridi
    els.verifyBanner.className =
      "verify-banner " +
      (isActive ? "verify-banner--active" : "verify-banner--passive");
    els.verifyBannerText.textContent = isActive
      ? member.role.toLocaleUpperCase("tr-TR") + " DOĞRULANDI"
      : "PASİF / GEÇERSİZ KART";

    // Kart bilgileri
    els.tierTagline.textContent = meta.tagline;
    els.tierIcon.innerHTML = meta.icon;
    els.memberRole.textContent = member.role;
    els.memberName.textContent = member.name;
    els.memberTierSub.textContent = meta.sub;

    if (member.nickname) {
      els.memberNickWrap.hidden = false;
      els.memberNick.textContent = member.nickname;
    } else {
      els.memberNickWrap.hidden = true;
    }

    els.memberCode.textContent = member.code;
    els.memberTerm.textContent = member.term || "2026–2027";
    els.memberStatus.textContent = isActive ? "AKTİF" : "PASİF";
    els.memberStatus.className =
      "meta-cell__value " +
      (isActive ? "status-pill--active" : "status-pill--passive");

    // Yerel SVG QR Kod (?verify=1 ekli — kafe görevlisinin telefonuna kaydetmez)
    const qrUrl = buildQrVerifyUrl(activePassToken);
    try {
      els.qrBox.innerHTML = window.ESOGU_QR.toSvg(qrUrl, 2);
    } catch {
      els.qrBox.textContent = member.code;
    }

    document.title = member.name + " | ESOGÜ Player Pass";
    showOnly(els.viewCard);
    startClock();
  }

  function clearLookupError() {
    if (els.lookupError) els.lookupError.hidden = true;
    [els.lookupInput, els.lookupPin].forEach((input) => {
      if (!input) return;
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    });
  }

  function showInlineLookupError(title, desc) {
    if (els.lookupError && els.lookupErrorTitle && els.lookupErrorDesc) {
      els.lookupErrorTitle.textContent = title;
      els.lookupErrorDesc.textContent = desc;
      els.lookupError.hidden = false;
      if (els.lookupInput) {
        els.lookupInput.setAttribute("aria-invalid", "true");
        els.lookupInput.setAttribute("aria-describedby", "lookupError");
      }
      if (els.lookupPin && els.lookupPin.value.trim()) {
        els.lookupPin.setAttribute("aria-invalid", "true");
        els.lookupPin.setAttribute("aria-describedby", "lookupError");
      }
      showOnly(els.viewLookup);
      els.lookupInput.focus();
      return;
    }
    showError(title, desc);
  }

  function showError(title, desc) {
    els.errorTitle.textContent = title;
    els.errorDesc.textContent = desc;
    showOnly(els.viewError);
  }

  async function requestPass(apiQuery, options) {
    const opts = options || {};
    const reportError = opts.inlineForm ? showInlineLookupError : showError;
    clearLookupError();
    showOnly(els.viewLoading);

    try {
      const res = await fetch("/api/pass?" + apiQuery + "&_=" + Date.now(), {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !data.ok) {
        if (opts.fromSavedDevice) {
          // Kayıtlı token artık geçersizse cihaz hafızasından temizle
          clearDeviceToken();
        }
        if (data && data.error === "NOT_CONFIGURED") {
          reportError(
            "Doğrulama Servisi Geçici Olarak Kullanılamıyor",
            "Üye doğrulama servisi şu an bakımda. Lütfen kısa süre sonra tekrar deneyin veya kulüp yönetimiyle iletişime geçin."
          );
          return;
        }
        if (data && data.error === "INVALID_CREDENTIALS") {
          reportError(
            "Giriş Başarısız",
            data.message || "Üye kodu veya 4 haneli PIN hatalı. Bilgilerini kontrol edip tekrar dene."
          );
          return;
        }
        reportError(
          "Kart Bulunamadı",
          (data && data.message) ||
            "Bu koda ait kayıtlı bir Player Pass bulunamadı. Üye Kodu ve 4 haneli PIN ile tekrar dene."
        );
        return;
      }

      const resolvedToken = data.passToken || data.member.code;

      // Üye kendi cihazındaysa otomatik kaydet ve adres çubuğundan gizli token'ı temizle
      if (!isVerifyMode) {
        saveDeviceToken(resolvedToken);
        if (window.location.pathname !== "/pass" || window.location.search) {
          try {
            window.history.replaceState({}, "", "/pass");
          } catch {
            // Sessizce geç
          }
        }
      }

      renderMemberCard(data.member, resolvedToken);
    } catch {
      reportError(
        "Bağlantı Hatası",
        "Doğrulama sunucusuna şu an ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene."
      );
    }
  }

  function fetchByToken(token, fromSavedDevice, inlineForm) {
    return requestPass("id=" + encodeURIComponent(token), {
      fromSavedDevice: Boolean(fromSavedDevice),
      inlineForm: Boolean(inlineForm),
    });
  }

  function fetchByCodeAndPin(code, pin) {
    return requestPass(
      "code=" + encodeURIComponent(code) + "&pin=" + encodeURIComponent(pin),
      { fromSavedDevice: false, inlineForm: true }
    );
  }

  // 3D Tilt + Hologram Parlama Efekti (prefers-reduced-motion saygılı, mouse + rAF izoleli)
  function initCardEffects() {
    const card = els.passCard;
    const holo = els.cardHolo;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tiltRaf = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let orientRaf = 0;
    let lastGamma = null;
    let lastBeta = null;

    function setHoloPos(px, py) {
      const target = holo || card;
      target.style.setProperty("--mx", px);
      target.style.setProperty("--my", py);
    }

    function applyTilt() {
      tiltRaf = 0;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(1, (lastClientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (lastClientY - rect.top) / rect.height));
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 14;
      card.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      setHoloPos((x * 100).toFixed(1) + "%", (y * 100).toFixed(1) + "%");
    }

    function resetTilt() {
      if (tiltRaf) {
        cancelAnimationFrame(tiltRaf);
        tiltRaf = 0;
      }
      card.classList.remove("is-tilting");
      card.style.transform = "";
      setHoloPos("50%", "20%");
    }

    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      card.classList.add("is-tilting");
    });
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (!card.classList.contains("is-tilting")) card.classList.add("is-tilting");
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
    });
    card.addEventListener("pointerleave", resetTilt);
    card.addEventListener("pointercancel", resetTilt);

    window.addEventListener(
      "deviceorientation",
      (e) => {
        if (els.viewCard.hidden || e.gamma == null || e.beta == null) return;
        lastGamma = e.gamma;
        lastBeta = e.beta;
        if (orientRaf) return;
        orientRaf = requestAnimationFrame(() => {
          orientRaf = 0;
          if (lastGamma == null || lastBeta == null) return;
          const nx = Math.max(0, Math.min(1, (lastGamma + 35) / 70));
          const ny = Math.max(0, Math.min(1, (lastBeta - 20) / 70));
          setHoloPos((nx * 100).toFixed(1) + "%", (ny * 100).toFixed(1) + "%");
        });
      },
      { passive: true }
    );
  }

  // Olay dinleyicileri
  [els.lookupInput, els.lookupPin].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) clearLookupError();
    });
  });

  els.lookupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const codeVal = els.lookupInput.value.trim();
    const pinVal = els.lookupPin.value.trim();

    if (!codeVal) {
      showInlineLookupError("Üye Kodu Gerekli", "Lütfen üye kodunu gir.");
      return;
    }

    isVerifyMode = false;

    if (pinVal) {
      fetchByCodeAndPin(codeVal, pinVal);
    } else {
      // Kullanıcı doğrudan gizli token'ını yapıştırdıysa yine de açsın
      fetchByToken(codeVal, false, true);
    }
  });

  els.errorRetryBtn.addEventListener("click", () => {
    isVerifyMode = false;
    try {
      window.history.replaceState({}, "", "/pass");
    } catch {
      // Sessizce geç
    }
    els.lookupPin.value = "";
    showOnly(els.viewLookup);
    els.lookupInput.focus();
  });

  els.refreshBtn.addEventListener("click", () => {
    if (activePassToken) {
      fetchByToken(activePassToken, false);
    }
  });

  let copyResetTimer = null;
  const copyIconEl = els.copyLinkBtn ? els.copyLinkBtn.querySelector("svg") : null;
  const defaultCopySvg = copyIconEl ? copyIconEl.innerHTML : "";

  els.copyLinkBtn.addEventListener("click", async () => {
    const url = activePassToken
      ? buildMemberLink(activePassToken)
      : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      clearTimeout(copyResetTimer);
      els.copyLinkLabel.textContent = "Link Kopyalandı";
      els.copyLinkBtn.classList.add("is-copied");
      if (copyIconEl) {
        copyIconEl.innerHTML = '<polyline points="20 6 9 17 4 12"/>';
      }
      copyResetTimer = setTimeout(() => {
        els.copyLinkLabel.textContent = "Kart Linkini Kopyala";
        els.copyLinkBtn.classList.remove("is-copied");
        if (copyIconEl) copyIconEl.innerHTML = defaultCopySvg;
      }, 2000);
    } catch {
      window.prompt("Özel kart bağlantınız:", url);
    }
  });

  els.forgetDeviceBtn.addEventListener("click", () => {
    clearDeviceToken();
    activePassToken = "";
    isVerifyMode = false;
    els.lookupInput.value = "";
    els.lookupPin.value = "";
    try {
      window.history.replaceState({}, "", "/pass");
    } catch {
      // Sessizce geç
    }
    showOnly(els.viewLookup);
    els.lookupInput.focus();
  });

  // Yalnızca localhost önizleme çubuğu
  if (isLocalHost && els.localPreviewBar) {
    els.localPreviewBar.hidden = false;
    els.localPreviewBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-demo]");
      if (!btn) return;
      const mode = btn.getAttribute("data-demo");
      if (mode === "lookup") {
        showOnly(els.viewLookup);
        return;
      }
      if (LOCAL_DEMOS[mode]) {
        renderMemberCard(LOCAL_DEMOS[mode], LOCAL_DEMOS[mode].code);
      }
    });
  }

  // Başlatma sırası:
  // 1. Localhost ?preview=... varsa önizle
  // 2. URL'de token varsa (/pass/<TOKEN> veya ?id=<TOKEN>) doğrulayıp aç
  // 3. Cihazda kayıtlı token varsa otomatik kendi kartını aç
  // 4. Hiçbiri yoksa Üye Kodu + PIN giriş ekranını göster
  initCardEffects();

  const urlToken = extractTokenFromUrl();
  const localDemoParam = isLocalHost ? urlParams.get("preview") : null;
  const savedToken = !isVerifyMode ? loadDeviceToken() : "";

  if (localDemoParam && LOCAL_DEMOS[localDemoParam]) {
    renderMemberCard(LOCAL_DEMOS[localDemoParam], LOCAL_DEMOS[localDemoParam].code);
  } else if (urlToken) {
    fetchByToken(urlToken, false);
  } else if (savedToken) {
    fetchByToken(savedToken, true);
  } else {
    showOnly(els.viewLookup);
  }
})();
