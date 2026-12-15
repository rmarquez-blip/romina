// Motor de Colorimetría, Proporciones Anatómicas y Catálogo de Tiendas

const COLOR_SEASONS = {
  "invierno-brillante": {
    name: "Invierno Brillante",
    description: "Los tonos profundos, puros y fríos crean un contraste armónico con tu piel y resaltan tu mirada.",
    palette: [
      { name: "Negro Azabache", hex: "#18181b" },
      { name: "Blanco Nieve", hex: "#f8fafc" },
      { name: "Azul Rey", hex: "#1d4ed8" },
      { name: "Fucsia Intenso", hex: "#db2777" },
      { name: "Verde Esmeralda", hex: "#047857" },
      { name: "Rojo Rubí", hex: "#be123c" },
      { name: "Gris Plata", hex: "#94a3b8" }
    ]
  },
  "verano-suave": {
    name: "Verano Suave y Luminoso",
    description: "Los tonos pastel empolvados y fríos iluminan tu subtono rosado de manera natural.",
    palette: [
      { name: "Azul Serenidad", hex: "#60a5fa" },
      { name: "Lavanda Suave", hex: "#a78bfa" },
      { name: "Rosa Cuarzo", hex: "#f472b6" },
      { name: "Verde Menta", hex: "#34d399" },
      { name: "Gris Perla", hex: "#cbd5e1" },
      { name: "Azul Marino", hex: "#1e3a8a" },
      { name: "Blanco Hueso", hex: "#f1f5f9" }
    ]
  },
  "otono-calido": {
    name: "Otoño Cálido y Envolvente",
    description: "Los tonos tierra, especiados y dorados potencian la calidez natural de tu piel.",
    palette: [
      { name: "Terracota", hex: "#c2410c" },
      { name: "Verde Oliva", hex: "#4d7c0f" },
      { name: "Mostaza Dorado", hex: "#ca8a04" },
      { name: "Chocolate", hex: "#451a03" },
      { name: "Crema Cálido", hex: "#fef3c7" },
      { name: "Borgoña Cálido", hex: "#881337" },
      { name: "Camel", hex: "#b45309" }
    ]
  },
  "primavera-vibrante": {
    name: "Primavera Clara y Vibrante",
    description: "Los colores cálidos, luminosos y llenos de vida aportan frescura inmediata a tu rostro.",
    palette: [
      { name: "Coral Vivo", hex: "#fb7185" },
      { name: "Turquesa Claro", hex: "#14b8a6" },
      { name: "Durazno", hex: "#fdba74" },
      { name: "Amarillo Sol", hex: "#eab308" },
      { name: "Verde Manzana", hex: "#65a30d" },
      { name: "Azul Cielo", hex: "#38bdf8" },
      { name: "Marfil", hex: "#fffbeb" }
    ]
  }
};

const BOUTIQUE_THEMES = {
  femenino: {
    wallColor: 0xffdce9,
    accentWall: 0xff8fab,
    floorColor: 0xfff5f8,
    trimColor: 0xffc2d1,
    neonColor: 0xff3e7f,
    ambientTint: 0xffe5ec,
    archColor: 0xff758f
  },
  masculino: {
    wallColor: 0xdbeafe,
    accentWall: 0x3b82f6,
    floorColor: 0xf0f7ff,
    trimColor: 0x1d4ed8,
    neonColor: 0x0284c7,
    ambientTint: 0xe0f2fe,
    archColor: 0x2563eb
  },
  unisex: {
    wallColor: 0xede9fe,
    accentWall: 0x8b5cf6,
    floorColor: 0xf7f5ff,
    trimColor: 0x10b981,
    neonColor: 0x9333ea,
    ambientTint: 0xf3e8ff,
    archColor: 0x7c3aed
  }
};

const GARMENT_CATALOG = {
  tops: {
    blazer: { name: "Blazer Sastre Entallado con Solapas", store: "Zara / Mango Studio", price: 69.90 },
    tshirt: { name: "Camiseta Algodón Corte Anatómico", store: "Uniqlo / H&M Conscious", price: 24.50 },
    crop: { name: "Top / Blusa Entallada Escote Cuadrado", store: "Stradivarius / Bershka", price: 32.00 },
    sweater: { name: "Suéter Cuello Alto Tejido Fino", store: "Massimo Dutti / Banana Republic", price: 58.00 }
  },
  bottoms: {
    trousers: { name: "Pantalón Sastre de Pinzas", store: "Mango / Zara Studio", price: 49.90 },
    jeans: { name: "Jeans Tiro Alto Moldeador", store: "Levi's Store / Pull&Bear", price: 64.00 },
    skirt: { name: "Falda Midi Plisada con Caída", store: "H&M Trend / Reserved", price: 39.90 },
    shorts: { name: "Bermuda Sastre / Shorts Entallados", store: "Springfield / Old Navy", price: 34.50 }
  },
  shoes: {
    sneakers: { name: "Zapatillas Urbanas de Piel", store: "Adidas Originals / Nike Store", price: 85.00 },
    boots: { name: "Botines Estilizados de Caño Medio", store: "Steve Madden / Aldo", price: 92.00 },
    heels: { name: "Zapatos de Vestir / Tacón Clásico", store: "Nine West / Clarks", price: 78.00 }
  }
};

function determineSeason(skinTone, eyeColor, hairColor) {
  const isWarmSkin = skinTone.includes("calida") || skinTone === "media-oliva";
  const isDarkHair = hairColor === "negro" || hairColor === "castano-calido";
  const isLightEyes = eyeColor === "azul-gris" || eyeColor === "verde";

  if (!isWarmSkin) {
    if (isDarkHair || skinTone === "oscura-fria") {
      return COLOR_SEASONS["invierno-brillante"];
    }
    return COLOR_SEASONS["verano-suave"];
  } else {
    if (isLightEyes || hairColor === "rubio" || skinTone === "clara-calida") {
      return COLOR_SEASONS["primavera-vibrante"];
    }
    return COLOR_SEASONS["otono-calido"];
  }
}

function getBodyAdvice(bodyType, height, weight) {
  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);
  let advice = "";

  switch (bodyType) {
    case "triangulo":
      advice = "Las prendas superiores estructuradas y tonos luminosos arriba equilibran tus hombros con tus caderas.";
      break;
    case "triangulo-inv":
      advice = "Los pantalones con caída recta armonizan la parte inferior y estilizan la línea de los hombros.";
      break;
    case "rectangulo":
      advice = "Los cortes entallados en cintura y blazers con pinzas definen curvas naturales y proporción.";
      break;
    case "ovalado":
      advice = "Las líneas verticales limpias y tejidos fluidos estilizan tu figura con total comodidad.";
      break;
    default:
      advice = "Tus proporciones equilibradas permiten lucir cortes entallados a la cintura y contrastes de color.";
  }

  if (height < 162) {
    advice += " Con " + height + " cm de estatura, el tiro alto y la continuidad de color alargan visualmente las piernas.";
  } else if (height > 178) {
    advice += " Con tus " + height + " cm, los bloques de color contrastantes resaltan tu porte.";
  }

  if (bmi > 27) {
    advice += " El patronaje anatómico acompaña tus curvas sin oprimir.";
  }

  return advice;
}

function generateInitialOutfits(profile, season) {
  const p = season.palette;
  const bodyAdvice = getBodyAdvice(profile.bodyType, profile.height, profile.weight);
  const isFem = profile.gender === "femenino";

  const outfits = [
    {
      id: 0,
      styleTag: "LOOK ESTRELLA #1 • CASUAL CHIC",
      title: "Esencia " + season.name,
      topStyle: "blazer",
      topColor: p[2].hex,
      bottomStyle: "trousers",
      bottomColor: p[0].hex,
      shoesStyle: "sneakers",
      shoesColor: p[1].hex,
      why: bodyAdvice + " El tono " + p[2].name + " ilumina tu rostro al instante."
    },
    {
      id: 1,
      styleTag: "LOOK #2 • URBANO & FRESCO",
      title: "Contraste Vibrante",
      topStyle: "tshirt",
      topColor: p[3].hex,
      bottomStyle: "jeans",
      bottomColor: p[5].hex,
      shoesStyle: "sneakers",
      shoesColor: p[6].hex,
      why: "Corte anatómico cómodo y moderno. El " + p[3].name + " resalta tu subtono de piel."
    },
    {
      id: 2,
      styleTag: "LOOK #3 • ELEGANTE / NOCHE",
      title: "Gala & Sofisticación",
      topStyle: isFem ? "crop" : "sweater",
      topColor: p[4].hex,
      bottomStyle: isFem ? "skirt" : "trousers",
      bottomColor: p[0].hex,
      shoesStyle: "heels",
      shoesColor: p[4].hex,
      why: "Silueta esculpida ideal para eventos usando " + p[4].name + " como protagonista."
    },
    {
      id: 3,
      styleTag: "LOOK #4 • EJECUTIVO MODERNO",
      title: "Sastrería A Medida",
      topStyle: "sweater",
      topColor: p[1].hex,
      bottomStyle: "trousers",
      bottomColor: p[5].hex,
      shoesStyle: "boots",
      shoesColor: p[0].hex,
      why: "Líneas limpias y ajuste perfecto en hombros, cintura y cadera."
    },
    {
      id: 4,
      styleTag: "LOOK #5 • FIN DE SEMANA",
      title: "Fresco & Versátil",
      topStyle: "tshirt",
      topColor: p[6].hex,
      bottomStyle: "shorts",
      bottomColor: p[2].hex,
      shoesStyle: "sneakers",
      shoesColor: p[3].hex,
      why: "Combinación ligera y 100% personalizable en prendas y tonos."
    }
  ];

  if (profile.styles.includes("elegante")) {
    [outfits[0], outfits[2]] = [outfits[2], outfits[0]];
  } else if (profile.styles.includes("urbano")) {
    [outfits[0], outfits[1]] = [outfits[1], outfits[0]];
  } else if (profile.styles.includes("ejecutivo")) {
    [outfits[0], outfits[3]] = [outfits[3], outfits[0]];
  }

  outfits.forEach((o, idx) => (o.id = idx));
  return outfits;
}
