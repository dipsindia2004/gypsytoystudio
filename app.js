// ============================================================================
// GYPSY TOY STUDIO — INTERACTIVE 3D PRODUCT PORTFOLIO CONTROLLER
// ============================================================================

(function () {
  "use strict";

  const state = {
    productId: PRODUCTS[0].id,
    colorKey: PRODUCTS[0].defaultColor,
    customName: PRODUCTS[0].defaultName,
    viewMode: "3d", // "3d" | "photo" | "dims"
    activePresetId: "iso",
    yaw: -36,
    pitch: 24,
    zoom: 1.0,
    targetYaw: -36,
    targetPitch: 24,
    targetZoom: 1.0,
    showDims: true,
    autoRotate: false,
    isDragging: false,
    tweening: false
  };

  let animFrameId = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getActiveProduct() {
    return PRODUCTS.find((p) => p.id === state.productId) || PRODUCTS[0];
  }

  function getActiveColor() {
    return COLOR_MAP[state.colorKey] || COLOR_MAP.Yellow;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function normalizeAngleDelta(from, to) {
    let d = ((to - from + 180) % 360 + 360) % 360 - 180;
    return d;
  }

  // Render main 3D canvas
  function drawMain3D() {
    const product = getActiveProduct();
    const color = getActiveColor();
    Studio3D.renderProduct3D($("main3DCanvas"), {
      productId: product.id,
      rgb: color.rgb,
      yaw: state.yaw,
      pitch: state.pitch,
      zoom: state.zoom,
      showDims: state.showDims,
      showName: product.supportsName,
      nameText: state.customName,
      showShadow: true,
      fillFactor: 0.72,
      centerYRatio: 0.52,
      strokeWidth: 0.85
    });

    const preset = CAMERA_PRESETS.find((p) => p.id === state.activePresetId);
    $("angleReadout").textContent = preset
      ? preset.label
      : `Custom (${Math.round(((state.yaw % 360) + 360) % 360)}° / ${Math.round(state.pitch)}°)`;
  }

  // Render all 6 synchronized side-view thumbnails
  function drawAllSideViews() {
    const product = getActiveProduct();
    const color = getActiveColor();
    document.querySelectorAll("#sidesGrid .side-card").forEach((card) => {
      const pid = card.getAttribute("data-preset-id");
      const preset = CAMERA_PRESETS.find((p) => p.id === pid);
      const canvas = card.querySelector("canvas");
      card.classList.toggle("active", state.activePresetId === pid);
      if (preset && canvas) {
        Studio3D.renderProduct3D(canvas, {
          productId: product.id,
          rgb: color.rgb,
          yaw: preset.yaw,
          pitch: preset.pitch,
          zoom: 1.0,
          showDims: false,
          showName: product.supportsName,
          nameText: state.customName,
          showShadow: true,
          orthographic: true,
          fillFactor: 0.76,
          centerYRatio: 0.52,
          strokeWidth: 0.65,
          bgEdge: "#F8F3EC"
        });
      }
    });
  }

  // Render true-to-scale 5-product comparison lineup
  function drawScaleLineup() {
    const color = getActiveColor();
    Studio3D.renderScaleLineup($("scaleLineupCanvas"), PRODUCTS, color.rgb, state.productId);
  }

  // Render UI Controls
  function renderProductTabs() {
    const container = $("productTabs");
    container.innerHTML = PRODUCTS.map((p) => {
      const active = p.id === state.productId ? " active" : "";
      const isCutout =
        p.id === "curved-book-rack" ||
        p.id === "single-pen-stand" ||
        p.id === "two-slot-stationery-organizer" ||
        p.id === "cutout-handle-storage-tote";
      return `
        <button type="button" class="product-tab${active}" data-product-id="${escapeHtml(p.id)}" role="tab" aria-selected="${p.id === state.productId}">
          <span class="tab-thumb${isCutout ? " is-cutout" : ""}">
            <img src="${escapeHtml(p.image)}" alt="">
          </span>
          <span class="tab-meta">
            <strong>${escapeHtml(p.shortTitle)}</strong>
            <span>${escapeHtml(p.dims.w)}×${escapeHtml(p.dims.d)}×${escapeHtml(p.dims.h)} cm</span>
          </span>
        </button>`;
    }).join("");

    container.querySelectorAll(".product-tab").forEach((btn) => {
      btn.addEventListener("click", () => selectProduct(btn.getAttribute("data-product-id")));
    });

    // Keep mobile product dropdown in sync
    const mobileSelect = $("mobileProductSelect");
    if (mobileSelect) {
      mobileSelect.innerHTML = PRODUCTS.map(
        (p) =>
          `<option value="${escapeHtml(p.id)}"${p.id === state.productId ? " selected" : ""}>${escapeHtml(p.code)}. ${escapeHtml(p.shortTitle)} (${escapeHtml(p.dims.w)}×${escapeHtml(p.dims.d)}×${escapeHtml(p.dims.h)} cm)</option>`
      ).join("");
      mobileSelect.value = state.productId;
    }
  }

  function renderInspector() {
    const p = getActiveProduct();
    const color = getActiveColor();

    $("specCode").textContent = `PRODUCT ${p.code} OF ${String(PRODUCTS.length).padStart(2, "0")}`;
    $("specTitle").textContent = p.title;
    $("specSubtitle").textContent = p.subtitle;
    $("specSummary").textContent = p.summary;
    $("specColorLabel").textContent = color.label;
    $("specDimsCm").textContent = p.dimensionsCm;
    $("specDimsIn").textContent = `(${p.dimensionsIn})`;
    $("specCompartments").textContent = p.compartments;
    $("specWeight").textContent = p.weight;
    $("specIdealFor").textContent = p.idealFor;

    const refLink = $("specRefLink");
    refLink.href = p.referenceUrl;
    refLink.textContent = `${p.referenceLabel} ↗`;

    $("specFitsList").innerHTML = p.fits
      .map((f) => `<li><strong>${escapeHtml(f.item)}:</strong> ${escapeHtml(f.detail)}</li>`)
      .join("");

    // Name preview input visibility
    const nameBlock = $("namePreviewBlock");
    if (p.supportsName) {
      nameBlock.hidden = false;
      $("specNameInput").value = state.customName;
      $("specNameCount").textContent = state.customName.length
        ? `${state.customName.length} chars • Auto-fit`
        : "Auto-fit";
    } else {
      nameBlock.hidden = true;
    }

    // Swatches with active checkmark (synced across both stage bar & inspector!)
    function applyColor(key) {
      state.colorKey = key;
      renderInspector();
      drawMain3D();
      drawAllSideViews();
      drawScaleLineup();
    }

    const stageColorName = $("stageColorName");
    if (stageColorName) stageColorName.textContent = color.label;

    const stageSwatches = $("stageSwatches");
    if (stageSwatches) {
      stageSwatches.innerHTML = COLOR_KEYS.map((key) => {
        const info = COLOR_MAP[key];
        const active = key === state.colorKey ? " active" : "";
        const mark = key === state.colorKey ? "&#10003;" : "";
        return `<button type="button" class="stage-swatch-btn${active}" style="background:${info.hex}" data-color-key="${escapeHtml(key)}" title="${escapeHtml(info.label)}" aria-label="${escapeHtml(info.label)}" aria-checked="${key === state.colorKey}">${mark}</button>`;
      }).join("");
      stageSwatches.querySelectorAll(".stage-swatch-btn").forEach((btn) => {
        btn.addEventListener("click", () => applyColor(btn.getAttribute("data-color-key")));
      });
    }

    const swatchContainer = $("inspectorSwatches");
    swatchContainer.innerHTML = COLOR_KEYS.map((key) => {
      const info = COLOR_MAP[key];
      const active = key === state.colorKey ? " active" : "";
      const mark = key === state.colorKey ? "&#10003;" : "";
      return `<button type="button" class="swatch-item${active}" style="background:${info.hex}" data-color-key="${escapeHtml(key)}" title="${escapeHtml(info.label)}" aria-label="${escapeHtml(info.label)}" aria-checked="${key === state.colorKey}">${mark}</button>`;
    }).join("");

    swatchContainer.querySelectorAll(".swatch-item").forEach((btn) => {
      btn.addEventListener("click", () => applyColor(btn.getAttribute("data-color-key")));
    });

    // Update studio photo & dimension sheet panes
    const photoImg = $("studioPhotoImg");
    photoImg.src = p.image;
    photoImg.alt = `${p.title} studio photo`;

    const dimsImg = $("dimsSheetImg");
    const fallback = $("dimsFallbackCard");
    if (p.dimsImage) {
      dimsImg.hidden = false;
      fallback.hidden = true;
      dimsImg.src = p.dimsImage;
      dimsImg.alt = `${p.title} dimensions sheet`;
    } else {
      dimsImg.hidden = true;
      fallback.hidden = false;
      fallback.innerHTML = `
        <h3>${escapeHtml(p.title)}</h3>
        <div class="big-dims">${escapeHtml(p.dimensionsCm)}</div>
        <p><strong>${escapeHtml(p.dimensionsIn)}</strong></p>
        <p>${escapeHtml(p.compartments)}</p>
        <p>Wall thickness: ~6 mm sturdy painted MDF wood</p>
        <p><em>Switch back to <strong>3D Interactive</strong> and enable <strong>Dimensions</strong> to inspect every side visually.</em></p>
      `;
    }
  }

  function renderCameraPresets() {
    const presetBar = $("cameraPresets");
    presetBar.innerHTML = CAMERA_PRESETS.map((pr) => {
      const active = state.activePresetId === pr.id ? " active" : "";
      return `<button type="button" class="preset-btn${active}" data-preset-id="${escapeHtml(pr.id)}">${escapeHtml(pr.label)}</button>`;
    }).join("");

    presetBar.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => jumpToPreset(btn.getAttribute("data-preset-id")));
    });

    const sidesGrid = $("sidesGrid");
    sidesGrid.innerHTML = CAMERA_PRESETS.map((pr) => {
      const active = state.activePresetId === pr.id ? " active" : "";
      return `
        <button type="button" class="side-card${active}" data-preset-id="${escapeHtml(pr.id)}">
          <canvas></canvas>
          <strong>${escapeHtml(pr.label)}</strong>
          <span>${escapeHtml(pr.hint)}</span>
        </button>`;
    }).join("");

    sidesGrid.querySelectorAll(".side-card").forEach((card) => {
      card.addEventListener("click", () => {
        const pid = card.getAttribute("data-preset-id");
        setViewMode("3d");
        jumpToPreset(pid);
        $("viewer").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function syncPresetHighlight() {
    document.querySelectorAll(".preset-btn, .side-card").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-preset-id") === state.activePresetId);
    });
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    document.querySelectorAll(".mode-btn").forEach((b) => {
      const isActive = b.getAttribute("data-mode") === mode;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", String(isActive));
    });
    document.querySelectorAll("[data-dock-mode]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-dock-mode") === mode);
    });

    $("pane3D").hidden = mode !== "3d";
    $("panePhoto").hidden = mode !== "photo";
    $("paneDims").hidden = mode !== "dims";
    $("stage3DToggles").style.visibility = mode === "3d" ? "visible" : "hidden";
    $("stageControlsBar").style.display = mode === "3d" ? "flex" : "none";

    if (mode === "3d") {
      requestAnimationFrame(drawMain3D);
    }
  }

  function selectProduct(id) {
    const p = PRODUCTS.find((item) => item.id === id);
    if (!p) return;
    state.productId = p.id;
    state.customName = p.defaultName || "";
    renderProductTabs();
    renderInspector();
    drawMain3D();
    drawAllSideViews();
    drawScaleLineup();

    // Auto-scroll active tab into view on horizontal mobile strip
    const activeTab = document.querySelector(`.product-tab[data-product-id="${id}"]`);
    if (activeTab && activeTab.scrollIntoView) {
      activeTab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function stepProduct(delta) {
    const idx = PRODUCTS.findIndex((item) => item.id === state.productId);
    const nextIdx = (idx + delta + PRODUCTS.length) % PRODUCTS.length;
    selectProduct(PRODUCTS[nextIdx].id);
  }

  function jumpToPreset(presetId) {
    const pr = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!pr) return;
    state.activePresetId = pr.id;
    state.autoRotate = false;
    $("toggleRotateBtn").classList.remove("active");
    state.targetYaw = pr.yaw;
    state.targetPitch = pr.pitch;
    state.targetZoom = pr.zoom;
    state.tweening = true;
    syncPresetHighlight();
    ensureLoop();
  }

  // Smooth animation loop (runs only during drag tween or auto-rotate)
  function ensureLoop() {
    if (animFrameId !== null) return;
    animFrameId = requestAnimationFrame(tick);
  }

  function tick() {
    animFrameId = null;
    let keepGoing = false;

    if (state.autoRotate && !state.isDragging && state.viewMode === "3d") {
      state.yaw = (state.yaw + 0.55) % 360;
      state.activePresetId = null;
      syncPresetHighlight();
      keepGoing = true;
    }

    if (state.tweening) {
      const dy = normalizeAngleDelta(state.yaw, state.targetYaw);
      const dp = state.targetPitch - state.pitch;
      const dz = state.targetZoom - state.zoom;
      state.yaw += dy * 0.16;
      state.pitch += dp * 0.16;
      state.zoom += dz * 0.16;
      $("zoomSlider").value = state.zoom.toFixed(2);
      if (Math.abs(dy) < 0.25 && Math.abs(dp) < 0.25 && Math.abs(dz) < 0.005) {
        state.yaw = state.targetYaw;
        state.pitch = state.targetPitch;
        state.zoom = state.targetZoom;
        state.tweening = false;
      } else {
        keepGoing = true;
      }
    }

    if (state.viewMode === "3d") drawMain3D();
    if (keepGoing) ensureLoop();
  }

  // Orbit pointer drag + touch pinch zoom + mouse wheel zoom
  function initOrbitControls() {
    const canvas = $("main3DCanvas");
    const activePointers = new Map();
    let lastX = 0;
    let lastY = 0;
    let lastPinchDist = null;

    function getPinchDist() {
      const pts = [...activePointers.values()];
      if (pts.length < 2) return null;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }

    canvas.addEventListener("pointerdown", (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      state.isDragging = true;
      state.tweening = false;
      state.activePresetId = null;
      syncPresetHighlight();
      lastX = e.clientX;
      lastY = e.clientY;
      lastPinchDist = getPinchDist();
      canvas.setPointerCapture(e.pointerId);
      $("dragHint").style.opacity = "0";
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size >= 2) {
        const dist = getPinchDist();
        if (dist && lastPinchDist) {
          const factor = dist / lastPinchDist;
          state.zoom = clamp(state.zoom * factor, 0.72, 1.45);
          $("zoomSlider").value = state.zoom.toFixed(2);
          drawMain3D();
        }
        lastPinchDist = dist;
        return;
      }

      if (!state.isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.yaw += dx * 0.65;
      state.pitch = clamp(state.pitch + dy * 0.45, -18, 86);
      drawMain3D();
    });

    function endDrag(e) {
      activePointers.delete(e.pointerId);
      lastPinchDist = getPinchDist();
      if (activePointers.size === 0) {
        state.isDragging = false;
        if (state.autoRotate) ensureLoop();
      } else {
        const remaining = [...activePointers.values()][0];
        lastX = remaining.x;
        lastY = remaining.y;
      }
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        state.tweening = false;
        state.zoom = clamp(state.zoom - e.deltaY * 0.001, 0.72, 1.45);
        $("zoomSlider").value = state.zoom.toFixed(2);
        drawMain3D();
      },
      { passive: false }
    );

    $("zoomSlider").addEventListener("input", (e) => {
      state.tweening = false;
      state.zoom = Number(e.target.value);
      drawMain3D();
    });
  }

  // Enquiry Modal Helpers
  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function buildEnquiryMessage() {
    const p = getActiveProduct();
    const color = getActiveColor();
    const customer = $("enqCustomerName").value.trim();
    const qty = Math.max(1, Number($("enqQty").value) || 1);
    const contact = $("enqPhone").value.trim();
    const nameLine = p.supportsName && state.customName.trim()
      ? `\n- Name on Front: ${state.customName.trim()}`
      : "";
    const customerLine = customer ? `\n- Customer: ${customer}` : "";
    const contactLine = contact ? `\n- City / Contact: ${contact}` : "";

    const msg =
      `Hi Gypsy Toy Studio,\n\nI would like to enquire about this product:\n` +
      `- Product: ${p.title}\n` +
      `- Size: ${p.dimensionsCm} (${p.dimensionsIn})\n` +
      `- Color: ${color.label}${nameLine}\n` +
      `- Quantity: ${qty}${customerLine}${contactLine}\n\n` +
      `Please share pricing and availability. Thank you!`;

    $("enqMessage").value = msg;

    const emailTo = STORE_CONFIG.email || "hello@gypsytoystudio.com";
    $("emailEnquiryBtn").href = `mailto:${emailTo}?subject=${encodeURIComponent(`Enquiry: ${p.title} (${color.label})`)}&body=${encodeURIComponent(msg)}`;

    const waBtn = $("whatsappEnquiryBtn");
    const waDigits = String(STORE_CONFIG.whatsappNumber || "").replace(/\D/g, "");
    if (waDigits) {
      waBtn.hidden = false;
      waBtn.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
    } else {
      waBtn.hidden = true;
    }

    return msg;
  }

  function openEnquiryModal() {
    const p = getActiveProduct();
    const color = getActiveColor();
    $("enquiryThumb").src = p.image;
    $("enquiryThumb").alt = p.title;
    $("enquiryProductName").textContent = p.title;
    $("enquiryMeta").textContent = `${color.label} • ${p.dimensionsCm}`;
    $("instaEnquiryBtn").href = STORE_CONFIG.instagramUrl;
    buildEnquiryMessage();

    const modal = $("enquiryModal");
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeEnquiryModal() {
    const modal = $("enquiryModal");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function copyEnquiryText(msg, toastText) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(() => showToast(toastText)).catch(() => showToast("Select the message box and copy manually."));
    } else {
      showToast("Select the message box and copy manually.");
    }
  }

  function init() {
    renderProductTabs();
    renderCameraPresets();
    renderInspector();
    initOrbitControls();

    // Enquiry modal wiring
    $("headerEnquireBtn").addEventListener("click", openEnquiryModal);
    $("openEnquiryBtn").addEventListener("click", openEnquiryModal);
    $("dockEnquireBtn").addEventListener("click", openEnquiryModal);
    $("closeEnquiryBtn").addEventListener("click", closeEnquiryModal);
    $("enquiryModal").addEventListener("click", (e) => {
      if (e.target === $("enquiryModal")) closeEnquiryModal();
    });
    $("enqCustomerName").addEventListener("input", buildEnquiryMessage);
    $("enqQty").addEventListener("input", buildEnquiryMessage);
    $("enqPhone").addEventListener("input", buildEnquiryMessage);
    $("copyEnquiryBtn").addEventListener("click", () => {
      copyEnquiryText($("enqMessage").value, "Enquiry message copied!");
    });
    $("instaEnquiryBtn").addEventListener("click", () => {
      copyEnquiryText($("enqMessage").value, "Message copied — paste it in Instagram DM!");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeEnquiryModal();
    });

    drawMain3D();
    drawAllSideViews();
    drawScaleLineup();

    // Redraw once Google Fonts (Pacifico script) finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        drawMain3D();
        drawAllSideViews();
      });
    }

    // Mode tabs + mobile sticky dock
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => setViewMode(btn.getAttribute("data-mode")));
    });
    document.querySelectorAll("[data-dock-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setViewMode(btn.getAttribute("data-dock-mode"));
        $("viewer").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Prev / Next product buttons + mobile dropdown
    $("prevProductBtn").addEventListener("click", () => stepProduct(-1));
    $("nextProductBtn").addEventListener("click", () => stepProduct(1));
    const mobileSelect = $("mobileProductSelect");
    if (mobileSelect) {
      mobileSelect.addEventListener("change", (e) => selectProduct(e.target.value));
    }

    // One-tap 45-degree rotate buttons
    $("rotateLeftBtn").addEventListener("click", () => {
      state.autoRotate = false;
      $("toggleRotateBtn").classList.remove("active");
      state.activePresetId = null;
      syncPresetHighlight();
      state.targetYaw = state.yaw - 45;
      state.targetPitch = state.pitch;
      state.targetZoom = state.zoom;
      state.tweening = true;
      ensureLoop();
    });

    $("rotateRightBtn").addEventListener("click", () => {
      state.autoRotate = false;
      $("toggleRotateBtn").classList.remove("active");
      state.activePresetId = null;
      syncPresetHighlight();
      state.targetYaw = state.yaw + 45;
      state.targetPitch = state.pitch;
      state.targetZoom = state.zoom;
      state.tweening = true;
      ensureLoop();
    });

    // Toggles
    $("toggleDimsBtn").addEventListener("click", (e) => {
      state.showDims = !state.showDims;
      e.currentTarget.classList.toggle("active", state.showDims);
      drawMain3D();
    });

    $("toggleRotateBtn").addEventListener("click", (e) => {
      state.autoRotate = !state.autoRotate;
      e.currentTarget.classList.toggle("active", state.autoRotate);
      if (state.autoRotate) {
        state.tweening = false;
        ensureLoop();
      }
    });

    $("resetCamBtn").addEventListener("click", () => {
      setViewMode("3d");
      jumpToPreset("iso");
    });

    // Name preview input (no character limit — auto-fits up to front box width)
    $("specNameInput").addEventListener("input", (e) => {
      const val = e.target.value;
      state.customName = val;
      $("specNameCount").textContent = val.length ? `${val.length} chars • Auto-fit` : "Auto-fit";
      drawMain3D();
      drawAllSideViews();
    });

    // Resize redraw
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        drawMain3D();
        drawAllSideViews();
        drawScaleLineup();
      }, 100);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
