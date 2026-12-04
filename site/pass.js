/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass İstemci Motoru
 * - URL'den (/pass/ESOGU-042 veya /pass?id=ESOGU-042) üye kodunu çözer
 * - /api/pass üzerinden canlı doğrulama yapar
 * - 3 kademe temasını (Aktif Üye / Takım Oyuncusu / Yönetim Kurulu) uygular
 * - Anti-SS canlı saat, 3D hologram tilt ve yerel SVG QR kod üretir
 */
(function () {
  "use strict";

  const TIER_META = {
    member: {
      tagline: "OFFICIAL MEMBER PASS",
      sub: "ESOGÜ AKTİF ÜYE",
      icon:
        '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    },
    player: {
      tagline: "OFFICIAL ROSTER PASS",
      sub: "ESOGÜ TAKIM OYUNCUSU",
      icon:
        '<svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    },
    board: {
      tagline: "EXECUTIVE BOARD PASS",
      sub: "ESOGÜ YÖNETİM KURULU",
      icon:
        '<svg viewBox="0 0 24 24"><path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z"/><path d="M4 21h16"/></svg>',
    },
  };

  // Yalnızca localhost / 127.0.0.1 üzerinde tasarım testi için kullanılan yerel örnekler.
  // Canlı domain'de hiçbir şekilde erişilemez ve kullanılmaz.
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
    errorTitle: document.getElementById("errorTitle"),
    errorDesc: document.getElementById("errorDesc"),
    errorRetryBtn: document.getElementById("errorRetryBtn"),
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
    refreshBtn: document.getElementById("refreshBtn"),
    copyLinkBtn: document.getElementById("copyLinkBtn"),
    copyLinkLabel: document.getElementById("copyLinkLabel"),
  };

  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  let currentQueryCode = "";
  let clockTimer = null;

  function showOnly(targetEl) {
    els.viewLookup.hidden = true;
    els.viewLoading.hidden = true;
    els.viewError.hidden = true;
    els.viewCard.hidden = true;
    targetEl.hidden = false;
  }

  function extractCodeFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const paramCode = (
      params.get("id") ||
      params.get("code") ||
      params.get("t") ||
      ""
    ).trim();
    if (paramCode) return paramCode;

    // /pass/ESOGU-042 biçimindeki kısa link desteği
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

  function buildShareUrl(code) {
    return window.location.origin + "/pass?id=" + encodeURIComponent(code);
  }

  function renderMemberCard(member, queryCode) {
    const tierKey = TIER_META[member.tier] ? member.tier : "member";
    const meta = TIER_META[tierKey];
    const isActive = Boolean(member.active);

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
    els.memberStatus.textContent = isActive ? "✅ AKTİF" : "❌ PASİF";
    els.memberStatus.className =
      "meta-cell__value " +
      (isActive ? "status-pill--active" : "status-pill--passive");

    // Yerel SVG QR Kod üretimi (sıfır dış istek)
    const verifyUrl = buildShareUrl(queryCode || member.code);
    try {
      els.qrBox.innerHTML = window.ESOGU_QR.toSvg(verifyUrl, 2);
    } catch {
      els.qrBox.textContent = member.code;
    }

    document.title = member.name + " | ESOGÜ Player Pass";
    showOnly(els.viewCard);
    startClock();
  }

  function showError(title, desc) {
    els.errorTitle.textContent = title;
    els.errorDesc.textContent = desc;
    showOnly(els.viewError);
  }

  async function fetchAndRenderPass(code) {
    currentQueryCode = code;
    showOnly(els.viewLoading);

    try {
      const res = await fetch(
        "/api/pass?id=" + encodeURIComponent(code) + "&_=" + Date.now(),
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !data.ok) {
        if (data && data.error === "NOT_CONFIGURED") {
          showError(
            "Veri Kaynağı Bağlanmadı",
            "Vercel ortam değişkenlerine Google E-Tablo CSV linki (PASS_SHEET_CSV_URL) henüz eklenmemiş."
          );
          return;
        }
        showError(
          "Kart Bulunamadı",
          (data && data.message) ||
            "Bu koda ait kayıtlı bir Player Pass bulunamadı. Kodu kontrol edip tekrar deneyin."
        );
        return;
      }

      renderMemberCard(data.member, code);
    } catch {
      showError(
        "Bağlantı Hatası",
        "Doğrulama sunucusuna şu an ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."
      );
    }
  }

  // 3D Tilt + Hologram Parlama Efekti (fare + dokunmatik + jiroskop)
  function initCardEffects() {
    const card = els.passCard;
    if (!card) return;

    function updateTilt(clientX, clientY) {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 14;
      card.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    }

    function resetTilt() {
      card.style.transform = "rotateX(0deg) rotateY(0deg)";
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "20%");
    }

    card.addEventListener("pointermove", (e) => {
      updateTilt(e.clientX, e.clientY);
    });
    card.addEventListener("pointerleave", resetTilt);
    card.addEventListener("pointercancel", resetTilt);

    // Mobil cihaz eğimiyle pasif hologram kayması (izin gerektirmeyen tarayıcılarda)
    window.addEventListener(
      "deviceorientation",
      (e) => {
        if (els.viewCard.hidden || e.gamma == null || e.beta == null) return;
        const nx = Math.max(0, Math.min(1, (e.gamma + 35) / 70));
        const ny = Math.max(0, Math.min(1, (e.beta - 20) / 70));
        card.style.setProperty("--mx", (nx * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (ny * 100).toFixed(1) + "%");
      },
      { passive: true }
    );
  }

  // Olay dinleyicileri
  els.lookupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = els.lookupInput.value.trim();
    if (!val) {
      els.lookupInput.focus();
      return;
    }
    const targetUrl = "/pass?id=" + encodeURIComponent(val);
    window.history.pushState({}, "", targetUrl);
    fetchAndRenderPass(val);
  });

  els.errorRetryBtn.addEventListener("click", () => {
    window.history.pushState({}, "", "/pass");
    els.lookupInput.value = "";
    showOnly(els.viewLookup);
    els.lookupInput.focus();
  });

  els.refreshBtn.addEventListener("click", () => {
    if (currentQueryCode) {
      fetchAndRenderPass(currentQueryCode);
    }
  });

  els.copyLinkBtn.addEventListener("click", async () => {
    const url = currentQueryCode
      ? buildShareUrl(currentQueryCode)
      : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      els.copyLinkLabel.textContent = "Link Kopyalandı ✓";
      setTimeout(() => {
        els.copyLinkLabel.textContent = "Kart Linkini Kopyala";
      }, 2000);
    } catch {
      window.prompt("Kart bağlantısı:", url);
    }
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
        currentQueryCode = LOCAL_DEMOS[mode].code;
        renderMemberCard(LOCAL_DEMOS[mode], LOCAL_DEMOS[mode].code);
      }
    });
  }

  // Başlat
  initCardEffects();

  const initialCode = extractCodeFromUrl();
  const params = new URLSearchParams(window.location.search);
  const localDemoParam = isLocalHost ? params.get("preview") : null;

  if (localDemoParam && LOCAL_DEMOS[localDemoParam]) {
    currentQueryCode = LOCAL_DEMOS[localDemoParam].code;
    renderMemberCard(LOCAL_DEMOS[localDemoParam], LOCAL_DEMOS[localDemoParam].code);
  } else if (initialCode) {
    fetchAndRenderPass(initialCode);
  } else {
    showOnly(els.viewLookup);
  }
})();
