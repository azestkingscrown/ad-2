(function () {
  "use strict";

  const PHONE_DISPLAY = "010-2770-1253";

  // Exact required service order & verified price ranges (in 만원; null = 상담 문의)
  const ITEMS = [
    { key: "2in1", label: "투인원(스탠드1+벽걸이1)", min: 20, max: 23 },
    { key: "stand", label: "스탠드", min: 12, max: 18 },
    { key: "wall", label: "벽걸이", min: 6, max: 8 },
    { key: "1way", label: "원웨이(1WAY)", min: 7, max: 9 },
    { key: "4way", label: "포웨이(4WAY)", min: 14, max: 20 },
    { key: "2way", label: "투웨이(2WAY)", min: 9, max: 12 },
    { key: "window", label: "창문형", min: null, max: null }
  ];

  const ADDONS = [
    { id: "addon-refrigerant", label: "냉매보충", min: 7, max: 7 },
    { id: "addon-install", label: "에어컨 설치·이전설치", min: null, max: null }
  ];

  const state = {
    qty: Object.fromEntries(ITEMS.map((item) => [item.key, 0]))
  };

  let lastFocusEl = null;
  let toastTimer = null;

  // Helpers
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2800);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      }
    } catch (_) {
      // Fall through to execCommand fallback
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (ok) {
        showToast(successMsg);
        return true;
      }
    } catch (_) {
      // Ignore fallback error
    }
    showToast("복사하지 못했습니다. 직접 선택해 복사해 주세요.");
    return false;
  }

  // 1. Mobile Navigation Toggle
  const menuToggle = document.getElementById("menu-toggle");
  const primaryNav = document.getElementById("primary-nav");

  function setMenuOpen(open) {
    if (!menuToggle || !primaryNav) return;
    primaryNav.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.contains("is-open");
      setMenuOpen(!isOpen);
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
  }

  // 2. Category Filter Pills
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const serviceCards = Array.from(document.querySelectorAll(".service-card"));

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = btn.getAttribute("data-filter");
      filterButtons.forEach((other) => {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      serviceCards.forEach((card) => {
        const category = card.getAttribute("data-category");
        const visible = selected === "all" || category === selected;
        card.hidden = !visible;
      });
    });
  });

  // 3. Quick Quote Estimator & Inquiry Text Builder
  const quoteTotalEl = document.getElementById("quote-total");
  const quoteDetailEl = document.getElementById("quote-summary-detail");
  const quoteRegionEl = document.getElementById("quote-region");
  const quoteResetBtn = document.getElementById("quote-reset");

  function computeQuote() {
    let minTotal = 0;
    let maxTotal = 0;
    let hasFixedPrice = false;
    let hasConsultItem = false;
    const parts = [];

    ITEMS.forEach((item) => {
      const count = state.qty[item.key] || 0;
      if (count > 0) {
        parts.push(`${item.label} ${count}대`);
        if (item.min !== null && item.max !== null) {
          minTotal += item.min * count;
          maxTotal += item.max * count;
          hasFixedPrice = true;
        } else {
          hasConsultItem = true;
        }
      }
    });

    ADDONS.forEach((addon) => {
      const checkbox = document.getElementById(addon.id);
      if (checkbox && checkbox.checked) {
        parts.push(addon.label);
        if (addon.min !== null && addon.max !== null) {
          minTotal += addon.min;
          maxTotal += addon.max;
          hasFixedPrice = true;
        } else {
          hasConsultItem = true;
        }
      }
    });

    return {
      minTotal,
      maxTotal,
      hasFixedPrice,
      hasConsultItem,
      parts,
      hasSelection: parts.length > 0
    };
  }

  function formatEstimateText(q) {
    if (!q.hasSelection) return "항목을 선택해 주세요";
    if (!q.hasFixedPrice && q.hasConsultItem) return "상담 문의";
    const rangeStr =
      q.minTotal === q.maxTotal
        ? `${q.minTotal}만원`
        : `${q.minTotal}~${q.maxTotal}만원`;
    return q.hasConsultItem
      ? `예상 ${rangeStr} + 상담 항목`
      : `예상 ${rangeStr}`;
  }

  function buildInquiryMessage(q) {
    if (!q.hasSelection) return "";
    const region = quoteRegionEl ? quoteRegionEl.value : "송파";
    const est = formatEstimateText(q);
    return `[산들바람 문의] 지역: ${region} / 항목: ${q.parts.join(", ")} (${est}) — 예약 및 견적 문의드립니다.`;
  }

  function renderQuote() {
    ITEMS.forEach((item) => {
      const qtyEl = document.getElementById(`qty-${item.key}`);
      if (qtyEl) qtyEl.textContent = String(state.qty[item.key] || 0);
    });

    const q = computeQuote();
    if (quoteTotalEl) {
      quoteTotalEl.textContent = formatEstimateText(q);
    }
    if (quoteDetailEl) {
      if (q.hasSelection) {
        const region = quoteRegionEl ? quoteRegionEl.value : "송파";
        quoteDetailEl.textContent = `선택 지역: ${region} · ${q.parts.join(", ")} · ※ 에어컨 대수, 업종(기름), 층고(높이), 에어컨 모델에 따라 약간의 추가금이 발생할 수 있습니다.`;
      } else {
        quoteDetailEl.textContent =
          "※ 에어컨 대수, 업종(기름), 층고(높이), 에어컨 모델에 따라 약간의 추가금이 발생할 수 있습니다.";
      }
    }
  }

  document.querySelectorAll("[data-qty-change]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-target");
      const delta = Number(btn.getAttribute("data-qty-change"));
      if (!key || !(key in state.qty)) return;
      const next = Math.max(0, Math.min(20, state.qty[key] + delta));
      state.qty[key] = next;
      renderQuote();
    });
  });

  ADDONS.forEach((addon) => {
    const checkbox = document.getElementById(addon.id);
    if (checkbox) checkbox.addEventListener("change", renderQuote);
  });

  if (quoteRegionEl) {
    quoteRegionEl.addEventListener("change", renderQuote);
  }

  if (quoteResetBtn) {
    quoteResetBtn.addEventListener("click", () => {
      ITEMS.forEach((item) => {
        state.qty[item.key] = 0;
      });
      ADDONS.forEach((addon) => {
        const checkbox = document.getElementById(addon.id);
        if (checkbox) checkbox.checked = false;
      });
      renderQuote();
      showToast("선택 항목을 초기화했습니다.");
    });
  }

  // Card shortcut -> add item & scroll to #quote-box
  document.querySelectorAll("[data-add-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-add-item");
      const item = ITEMS.find((it) => it.key === key);
      if (!item) return;
      state.qty[key] = Math.min(20, (state.qty[key] || 0) + 1);
      renderQuote();
      const box = document.getElementById("quote-box");
      if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast(`${item.label} 1대가 간편 견적에 담겼습니다.`);
    });
  });

  // Extra service card shortcut -> toggle addon & scroll to #quote-box
  document.querySelectorAll("[data-toggle-addon]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-toggle-addon");
      const addon = ADDONS.find((it) => it.id === id);
      const checkbox = id ? document.getElementById(id) : null;
      if (!addon || !checkbox) return;
      checkbox.checked = true;
      renderQuote();
      const box = document.getElementById("quote-box");
      if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast(`${addon.label} 항목을 견적에 추가했습니다.`);
    });
  });

  // 4. SMS Link Helper (preserves native sms: link on mobile & copies helpful text)
  document.querySelectorAll("[data-sms-link]").forEach((link) => {
    link.addEventListener("click", () => {
      const includeQuote = link.getAttribute("data-include-quote") === "true";
      const q = computeQuote();
      if (includeQuote && q.hasSelection) {
        const msg = buildInquiryMessage(q);
        copyText(msg, `문자 번호(${PHONE_DISPLAY}) 연결 · 견적 문구가 복사되었습니다.`);
      } else {
        copyText(PHONE_DISPLAY, `전화/문자 번호 ${PHONE_DISPLAY}가 복사되었습니다.`);
      }
    });
  });

  // 5. Real Fieldwork Photo Lightbox
  const LIGHTBOX_ITEMS = [
    {
      src: "images/work-1way-before.jpg",
      alt: "천장형 원웨이(1WAY) 에어컨 분해 직후 송풍팬과 열교환기 오염 모습",
      badge: "세척 전",
      badgeClass: "work-badge-before",
      title: "분해 직후 내부 오염 확인 (원웨이 1WAY)",
      caption: "천장형 원웨이 본체를 분해했을 때 송풍팬과 열교환기에 쌓인 묵은 먼지와 곰팡이 상태입니다."
    },
    {
      src: "images/work-1way-after.jpg",
      alt: "천장형 원웨이(1WAY) 에어컨 완전 분해세척 완료 모습",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "완전 분해세척 완료 (원웨이 1WAY)",
      caption: "드레인판과 내부 케이스, 송풍팬, 프론트 패널까지 꼼꼼하게 세정해 본래의 깨끗한 상태로 되돌렸습니다."
    },
    {
      src: "images/work-stand-before.jpg",
      alt: "스탠드 무풍 에어컨 송풍팬과 원형 그릴 세척 전 오염 모습",
      badge: "세척 전",
      badgeClass: "work-badge-before",
      title: "송풍팬·원형 그릴 오염 확인 (스탠드 무풍)",
      caption: "겉으로는 보이지 않는 원형 송풍팬 날개와 투명 그릴 틈새에 겹겹이 쌓인 먼지와 검은 곰팡이입니다."
    },
    {
      src: "images/work-stand-process.jpg",
      alt: "스탠드 무풍 에어컨 바닥 보양 후 열교환기 고압세척 및 부품 분해 과정",
      badge: "분해·세정",
      badgeClass: "work-badge-process",
      title: "보양 후 고압세정·부품 분해 (스탠드 무풍)",
      caption: "작업 공간에 방수 매트를 깔고 열교환기 고압 세척과 핵심 부품 완전 분해 세정을 꼼꼼히 진행합니다."
    },
    {
      src: "images/work-stand-after.jpg",
      alt: "스탠드 무풍 에어컨 송풍팬과 투명 그릴 세정 및 건조 완료 모습",
      badge: "세척 완료",
      badgeClass: "work-badge-after",
      title: "부품 세정 및 송풍 건조 마무리 (스탠드 무풍)",
      caption: "검은 송풍팬과 투명 그릴을 새것처럼 세척한 뒤 에어 블로워로 물기까지 말끔히 건조해 조립합니다."
    },
    {
      src: "images/work-process-01.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 1",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-02.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 2",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-03.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 3",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-04.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 4",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-05.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 5",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-06.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 6",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-07.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 7",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-process-08.jpg",
      alt: "에어컨 완전 분해세척 중 실제 현장 사진 8",
      badge: "세척 중",
      badgeClass: "work-badge-process",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-01.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 1",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-02.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 2",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-03.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 3",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-04.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 4",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-05.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 5",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-06.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 6",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-07.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 7",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-08.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 8",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-09.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 9",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-10.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 10",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-11.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 11",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    },
    {
      src: "images/work-after-12.jpg",
      alt: "에어컨 완전 분해세척 완료 실제 현장 사진 12",
      badge: "세척 후",
      badgeClass: "work-badge-after",
      title: "",
      caption: ""
    }
  ];

  const lightboxModal = document.getElementById("photo-lightbox");
  const lightboxCloseBtn = document.getElementById("lightbox-close");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxBadge = document.getElementById("lightbox-badge");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxFigcaption = lightboxModal ? lightboxModal.querySelector(".lightbox-caption") : null;
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  let lightboxIndex = 0;

  function renderLightboxItem(index) {
    const total = LIGHTBOX_ITEMS.length;
    lightboxIndex = (index + total) % total;
    const item = LIGHTBOX_ITEMS[lightboxIndex];
    if (lightboxImg) {
      lightboxImg.src = item.src;
      lightboxImg.alt = item.alt;
    }
    if (lightboxBadge) {
      lightboxBadge.textContent = item.badge;
      lightboxBadge.className = `lightbox-badge ${item.badgeClass}`;
    }
    if (lightboxCounter) {
      lightboxCounter.textContent = `${lightboxIndex + 1} / ${total}`;
    }
    if (lightboxTitle) lightboxTitle.textContent = item.title;
    if (lightboxCaption) lightboxCaption.textContent = item.caption;
    if (lightboxFigcaption) {
      lightboxFigcaption.hidden = !item.title && !item.caption;
    }
  }

  function openLightbox(index) {
    if (!lightboxModal) return;
    lastFocusEl = document.activeElement;
    renderLightboxItem(index);
    lightboxModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (lightboxCloseBtn) lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    if (!lightboxModal || lightboxModal.hidden) return;
    lightboxModal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusEl && typeof lastFocusEl.focus === "function") {
      lastFocusEl.focus();
    }
  }

  document.querySelectorAll("[data-lightbox-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-lightbox-index"));
      openLightbox(Number.isNaN(idx) ? 0 : idx);
    });
  });

  if (lightboxCloseBtn) {
    lightboxCloseBtn.addEventListener("click", closeLightbox);
  }
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", () => renderLightboxItem(lightboxIndex - 1));
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", () => renderLightboxItem(lightboxIndex + 1));
  }
  if (lightboxModal) {
    lightboxModal.addEventListener("click", (event) => {
      if (event.target === lightboxModal) closeLightbox();
    });
  }

  // Global keyboard handler
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (lightboxModal && !lightboxModal.hidden) {
        closeLightbox();
      } else if (primaryNav && primaryNav.classList.contains("is-open")) {
        setMenuOpen(false);
      }
    } else if (lightboxModal && !lightboxModal.hidden) {
      if (event.key === "ArrowLeft") {
        renderLightboxItem(lightboxIndex - 1);
      } else if (event.key === "ArrowRight") {
        renderLightboxItem(lightboxIndex + 1);
      }
    }
  });

  // Initial render
  renderQuote();
})();
