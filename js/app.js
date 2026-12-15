// Lógica Principal de Dress-Amazing

document.addEventListener("DOMContentLoaded", () => {
  const onboardingScreen = document.getElementById("onboarding-screen");
  const boutiqueScreen = document.getElementById("boutique-screen");
  const profileForm = document.getElementById("profile-form");

  const heightInput = document.getElementById("user-height");
  const heightVal = document.getElementById("height-val");
  const weightInput = document.getElementById("user-weight");
  const weightVal = document.getElementById("weight-val");

  const skinSwatches = document.querySelectorAll("#skin-swatches .swatch");
  const skinToneInput = document.getElementById("skin-tone");
  const eyeColorSelect = document.getElementById("eye-color");
  const hairColorSelect = document.getElementById("hair-color");
  const liveSeasonPreview = document.getElementById("live-season-preview");
  const styleChips = document.querySelectorAll("#style-chips .chip");

  const canvasContainer = document.getElementById("canvas-container");
  const hudGreeting = document.getElementById("hud-greeting");
  const hudSeasonBadge = document.getElementById("hud-season-badge");
  const hudSwatches = document.getElementById("hud-swatches");
  const quickBtnsContainer = document.getElementById("mannequin-quick-buttons");

  const customizerPanel = document.getElementById("customizer-panel");
  const btnClosePanel = document.getElementById("btn-close-panel");
  const panelOutfitStyle = document.getElementById("panel-outfit-style");
  const panelOutfitName = document.getElementById("panel-outfit-name");
  const panelWhyFits = document.getElementById("panel-why-fits");

  const selectTopStyle = document.getElementById("select-top-style");
  const selectBottomStyle = document.getElementById("select-bottom-style");
  const selectShoesStyle = document.getElementById("select-shoes-style");

  const topColorOptions = document.getElementById("top-color-options");
  const bottomColorOptions = document.getElementById("bottom-color-options");
  const shoesColorOptions = document.getElementById("shoes-color-options");

  const garmentList = document.getElementById("garment-list");
  const outfitTotalPrice = document.getElementById("outfit-total-price");
  const btnAddOutfit = document.getElementById("btn-add-outfit");

  const btnBackProfile = document.getElementById("btn-back-profile");
  const btnTogglePose = document.getElementById("btn-toggle-pose");
  const btnCart = document.getElementById("btn-cart");
  const cartCount = document.getElementById("cart-count");
  const cartModal = document.getElementById("cart-modal");
  const btnCloseCart = document.getElementById("btn-close-cart");
  const cartItemsContainer = document.getElementById("cart-items-container");
  const cartGrandTotal = document.getElementById("cart-grand-total");
  const btnExportLookbook = document.getElementById("btn-export-lookbook");
  const toastEl = document.getElementById("toast");

  let boutique3D = null;
  let currentProfile = null;
  let currentSeason = null;
  let currentOutfits = [];
  let selectedMannequinIndex = 0;
  let savedCart = [];

  function updateLiveSeason() {
    const season = determineSeason(
      skinToneInput.value,
      eyeColorSelect.value,
      hairColorSelect.value
    );
    liveSeasonPreview.innerHTML = `🎨 Estación cromática: <strong>${season.name}</strong>`;
  }

  heightInput.addEventListener("input", () => {
    heightVal.textContent = `${heightInput.value} cm`;
  });

  weightInput.addEventListener("input", () => {
    weightVal.textContent = `${weightInput.value} kg`;
  });

  skinSwatches.forEach(btn => {
    btn.addEventListener("click", () => {
      skinSwatches.forEach(s => s.classList.remove("active"));
      btn.classList.add("active");
      skinToneInput.value = btn.dataset.value;
      updateLiveSeason();
    });
  });

  eyeColorSelect.addEventListener("change", updateLiveSeason);
  hairColorSelect.addEventListener("change", updateLiveSeason);

  styleChips.forEach(chip => {
    chip.addEventListener("click", () => {
      const cb = chip.querySelector("input");
      cb.checked = !cb.checked;
      chip.classList.toggle("active", cb.checked);
    });
  });

  profileForm.addEventListener("submit", e => {
    e.preventDefault();

    const selectedStyles = Array.from(document.querySelectorAll("#style-chips input:checked")).map(
      el => el.value
    );

    currentProfile = {
      name: document.getElementById("user-name").value.trim() || "Invitado/a",
      gender: document.getElementById("user-gender").value,
      bodyType: document.getElementById("body-type").value,
      height: parseInt(heightInput.value, 10),
      weight: parseInt(weightInput.value, 10),
      skinTone: skinToneInput.value,
      eyeColor: eyeColorSelect.value,
      hairColor: hairColorSelect.value,
      styles: selectedStyles.length ? selectedStyles : ["casual-chic"]
    };

    currentSeason = determineSeason(
      currentProfile.skinTone,
      currentProfile.eyeColor,
      currentProfile.hairColor
    );

    currentOutfits = generateInitialOutfits(currentProfile, currentSeason);

    onboardingScreen.classList.remove("active");
    boutiqueScreen.classList.add("active");

    hudGreeting.textContent = `Boutique de ${currentProfile.name}`;
    hudSeasonBadge.textContent = `Estación: ${currentSeason.name}`;
    hudSwatches.innerHTML = currentSeason.palette
      .map(c => `<span class="hud-dot" style="background:${c.hex}" title="${c.name}"></span>`)
      .join("");

    if (!boutique3D) {
      boutique3D = new Boutique3DScene(canvasContainer);
      boutique3D.onSelectMannequin = idx => openCustomizer(idx);
    }

    boutique3D.buildStore(currentProfile, currentOutfits);
    renderQuickButtons();
    openCustomizer(0);
  });

  function renderQuickButtons() {
    quickBtnsContainer.innerHTML = currentOutfits
      .map(
        (o, idx) =>
          `<button type="button" class="q-btn ${idx === selectedMannequinIndex ? "active" : ""}" data-idx="${idx}">
            Modelo #${idx + 1}: ${o.title}
          </button>`
      )
      .join("");

    quickBtnsContainer.querySelectorAll(".q-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.idx, 10);
        boutique3D.focusOnMannequin(idx);
        openCustomizer(idx);
      });
    });
  }

  function openCustomizer(index) {
    selectedMannequinIndex = index;
    const outfit = currentOutfits[index];
    if (!outfit) return;

    quickBtnsContainer.querySelectorAll(".q-btn").forEach((b, i) => {
      b.classList.toggle("active", i === index);
    });

    panelOutfitStyle.textContent = outfit.styleTag;
    panelOutfitName.textContent = outfit.title;
    panelWhyFits.textContent = outfit.why;

    selectTopStyle.value = outfit.topStyle;
    selectBottomStyle.value = outfit.bottomStyle;
    selectShoesStyle.value = outfit.shoesStyle;

    renderPalettePickers(outfit);
    renderGarmentStoresAndPrices(outfit);

    customizerPanel.classList.remove("hidden");
  }

  function renderPalettePickers(outfit) {
    const buildSwatches = (container, currentHex, onPick) => {
      container.innerHTML = currentSeason.palette
        .map(
          c => `<button type="button" class="mini-swatch ${
            c.hex.toLowerCase() === currentHex.toLowerCase() ? "selected" : ""
          }" style="background:${c.hex}" title="${c.name}" data-hex="${c.hex}"></button>`
        )
        .join("");

      container.querySelectorAll(".mini-swatch").forEach(sw => {
        sw.addEventListener("click", () => {
          onPick(sw.dataset.hex);
          applyCustomizationChange();
        });
      });
    };

    buildSwatches(topColorOptions, outfit.topColor, hex => {
      outfit.topColor = hex;
    });
    buildSwatches(bottomColorOptions, outfit.bottomColor, hex => {
      outfit.bottomColor = hex;
    });
    buildSwatches(shoesColorOptions, outfit.shoesColor, hex => {
      outfit.shoesColor = hex;
    });
  }

  function applyCustomizationChange() {
    const outfit = currentOutfits[selectedMannequinIndex];
    outfit.topStyle = selectTopStyle.value;
    outfit.bottomStyle = selectBottomStyle.value;
    outfit.shoesStyle = selectShoesStyle.value;

    const mData = boutique3D.mannequins[selectedMannequinIndex];
    if (mData) {
      boutique3D.updateMannequinOutfit(mData, outfit);
    }

    renderPalettePickers(outfit);
    renderGarmentStoresAndPrices(outfit);
  }

  selectTopStyle.addEventListener("change", applyCustomizationChange);
  selectBottomStyle.addEventListener("change", applyCustomizationChange);
  selectShoesStyle.addEventListener("change", applyCustomizationChange);

  function getColorName(hex) {
    const found = currentSeason.palette.find(c => c.hex.toLowerCase() === hex.toLowerCase());
    return found ? found.name : hex;
  }

  function renderGarmentStoresAndPrices(outfit) {
    const topItem = GARMENT_CATALOG.tops[outfit.topStyle];
    const botItem = GARMENT_CATALOG.bottoms[outfit.bottomStyle];
    const shoeItem = GARMENT_CATALOG.shoes[outfit.shoesStyle];

    const items = [
      { ...topItem, colorName: getColorName(outfit.topColor) },
      { ...botItem, colorName: getColorName(outfit.bottomColor) },
      { ...shoeItem, colorName: getColorName(outfit.shoesColor) }
    ];

    const total = items.reduce((acc, it) => acc + it.price, 0);

    garmentList.innerHTML = items
      .map(
        it => `
        <div class="garment-item">
          <div class="garment-info">
            <strong>${it.name} (${it.colorName})</strong>
            <span class="garment-store">📍 Disponible en: ${it.store}</span>
          </div>
          <div class="garment-price">$${it.price.toFixed(2)}</div>
        </div>
      `
      )
      .join("");

    outfitTotalPrice.textContent = `$${total.toFixed(2)} USD`;
  }

  btnClosePanel.addEventListener("click", () => {
    customizerPanel.classList.add("hidden");
  });

  btnBackProfile.addEventListener("click", () => {
    boutiqueScreen.classList.remove("active");
    onboardingScreen.classList.add("active");
  });

  btnTogglePose.addEventListener("click", () => {
    if (!boutique3D) return;
    const active = boutique3D.toggleTurntable();
    btnTogglePose.textContent = active ? "⏸ Pausar Rotación" : "🔄 Rotar Modelos";
  });

  btnAddOutfit.addEventListener("click", () => {
    const outfit = currentOutfits[selectedMannequinIndex];
    const topItem = GARMENT_CATALOG.tops[outfit.topStyle];
    const botItem = GARMENT_CATALOG.bottoms[outfit.bottomStyle];
    const shoeItem = GARMENT_CATALOG.shoes[outfit.shoesStyle];
    const total = topItem.price + botItem.price + shoeItem.price;

    savedCart.push({
      title: outfit.title,
      items: [
        `${topItem.name} [${getColorName(outfit.topColor)}] — ${topItem.store} ($${topItem.price.toFixed(2)})`,
        `${botItem.name} [${getColorName(outfit.bottomColor)}] — ${botItem.store} ($${botItem.price.toFixed(2)})`,
        `${shoeItem.name} [${getColorName(outfit.shoesColor)}] — ${shoeItem.store} ($${shoeItem.price.toFixed(2)})`
      ],
      total
    });

    cartCount.textContent = savedCart.length;
    showToast("¡Outfit guardado en tu selección!");
  });

  btnCart.addEventListener("click", () => {
    renderCartModal();
    cartModal.classList.remove("hidden");
  });

  btnCloseCart.addEventListener("click", () => {
    cartModal.classList.add("hidden");
  });

  function renderCartModal() {
    if (savedCart.length === 0) {
      cartItemsContainer.innerHTML = `<p class="empty-msg">Aún no has guardado outfits. Haz clic en cualquier maniquí de la tienda para personalizarlo y añadirlo.</p>`;
      cartGrandTotal.textContent = "$0.00 USD";
      return;
    }

    let grand = 0;
    cartItemsContainer.innerHTML = savedCart
      .map((entry, idx) => {
        grand += entry.total;
        return `
          <div class="cart-card">
            <div class="cart-card-head">
              <span>#${idx + 1} ${entry.title}</span>
              <span>$${entry.total.toFixed(2)} USD</span>
            </div>
            <ul style="padding-left:1.1rem; font-size:0.83rem; color:#4b4966;">
              ${entry.items.map(line => `<li>${line}</li>`).join("")}
            </ul>
          </div>
        `;
      })
      .join("");

    cartGrandTotal.textContent = `$${grand.toFixed(2)} USD`;
  }

  btnExportLookbook.addEventListener("click", () => {
    if (savedCart.length === 0) return;
    const text =
      `✨ DRESS-AMAZING - Guía de Compras de ${currentProfile.name} (${currentSeason.name}) ✨\n\n` +
      savedCart
        .map(
          (c, i) =>
            `Outfit ${i + 1}: ${c.title} (Total: $${c.total.toFixed(2)} USD)\n` +
            c.items.map(it => `  • ${it}`).join("\n")
        )
        .join("\n\n");

    navigator.clipboard.writeText(text).then(() => {
      showToast("📋 Guía copiada al portapapeles");
    });
  });

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    setTimeout(() => toastEl.classList.add("hidden"), 2400);
  }
});
