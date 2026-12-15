// Motor 3D de la Boutique Dress-Amazing con Maniquíes Anatómicos Realistas

class Boutique3DScene {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Control orbital + caminata libre WASD
    this.camTarget = new THREE.Vector3(0, 1.15, -2.2);
    this.camSpherical = { radius: 4.2, theta: 0, phi: 1.34 };
    this.desiredTarget = this.camTarget.clone();
    this.desiredSpherical = { ...this.camSpherical };

    this.keysPressed = {};
    this.isDragging = false;
    this.dragMoved = false;
    this.prevMouse = { x: 0, y: 0 };

    this.mannequins = [];
    this.clickableMeshes = [];
    this.turntableMode = false;
    this.onSelectMannequin = null;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    // Textura procedural de tejido sutil para que la ropa luzca como tela real
    this.fabricBumpTex = this._createFabricTexture();

    this._bindEvents();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _createFabricTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const v = ((x + y) % 4 === 0) ? 142 : 114;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 18);
    return tex;
  }

  buildStore(profile, outfits) {
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    this.mannequins = [];
    this.clickableMeshes = [];

    const theme = BOUTIQUE_THEMES[profile.gender] || BOUTIQUE_THEMES.femenino;
    this.scene.background = new THREE.Color(theme.wallColor);
    this.scene.fog = new THREE.FogExp2(theme.wallColor, 0.024);

    // Iluminación de estudio fotográfico / boutique de alta costura
    const hemiLight = new THREE.HemisphereLight(0xffffff, theme.ambientTint, 0.85);
    hemiLight.position.set(0, 10, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf5, 1.05);
    keyLight.position.set(4.5, 9, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 11;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    // Luz de relleno suave para suavizar sombras faciales y corporales
    const fillLight = new THREE.DirectionalLight(0xeef6ff, 0.45);
    fillLight.position.set(-5, 4, 4);
    this.scene.add(fillLight);

    // Luz trasera de contorno (rim light) que separa la silueta del fondo
    const rimLight = new THREE.PointLight(theme.neonColor, 0.75, 16);
    rimLight.position.set(0, 3.8, -5.2);
    this.scene.add(rimLight);

    this._buildRoomArchitecture(theme, profile.name);
    this._buildStoreDecorations(theme);

    const positions = [
      { x: 0, z: -2.2, rotY: 0 },
      { x: -3.0, z: -1.4, rotY: 0.32 },
      { x: 3.0, z: -1.4, rotY: -0.32 },
      { x: -5.3, z: 0.8, rotY: 0.62 },
      { x: 5.3, z: 0.8, rotY: -0.62 }
    ];

    outfits.forEach((outfit, idx) => {
      const pos = positions[idx] || { x: (idx - 2) * 2.8, z: -1.5, rotY: 0 };
      const mObj = this._createRealisticMannequin(outfit, profile, theme, pos);
      this.mannequins.push(mObj);
    });

    this.focusOnMannequin(0);
  }

  _buildRoomArchitecture(theme, userName) {
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx = tileCanvas.getContext("2d");
    const c1 = "#" + new THREE.Color(theme.floorColor).getHexString();
    const c2 = "#" + new THREE.Color(theme.trimColor).getHexString();
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = c2;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    const floorTex = new THREE.CanvasTexture(tileCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(10, 10);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.22, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 4.5, 0.025, 48),
      new THREE.MeshStandardMaterial({ color: theme.accentWall, roughness: 0.85 })
    );
    rug.position.set(0, 0.012, -1.5);
    rug.receiveShadow = true;
    this.scene.add(rug);

    const wallMat = new THREE.MeshStandardMaterial({ color: theme.wallColor, roughness: 0.72 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 0.4), wallMat);
    backWall.position.set(0, 3.75, -6.5);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.5, 20), wallMat);
    leftWall.position.set(-9.5, 3.75, 1);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.5, 20), wallMat);
    rightWall.position.set(9.5, 3.75, 1);
    this.scene.add(rightWall);

    // Letrero de boutique
    const signCanvas = document.createElement("canvas");
    signCanvas.width = 1024;
    signCanvas.height = 256;
    const sCtx = signCanvas.getContext("2d");
    sCtx.fillStyle = "#1b1a2e";
    sCtx.fillRect(0, 0, 1024, 256);
    sCtx.strokeStyle = "#" + new THREE.Color(theme.neonColor).getHexString();
    sCtx.lineWidth = 14;
    sCtx.strokeRect(14, 14, 996, 228);

    sCtx.fillStyle = "#ffffff";
    sCtx.font = "bold 74px sans-serif";
    sCtx.textAlign = "center";
    sCtx.fillText("✨ DRESS-AMAZING ✨", 512, 118);

    sCtx.fillStyle = "#ff85a2";
    sCtx.font = "bold 34px sans-serif";
    const labelName = userName ? "ATELIER EXCLUSIVO DE " + userName.toUpperCase() : "TU BOUTIQUE PERSONALIZADA";
    sCtx.fillText(labelName, 512, 188);

    const signTex = new THREE.CanvasTexture(signCanvas);
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.7, 0.18),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.3 })
    );
    signMesh.position.set(0, 4.35, -6.2);
    this.scene.add(signMesh);

    [-3.6, 0, 3.6].forEach((xPos, i) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.07, 16, 48, Math.PI),
        new THREE.MeshStandardMaterial({
          color: i === 1 ? theme.neonColor : theme.archColor,
          emissive: i === 1 ? theme.neonColor : theme.archColor,
          emissiveIntensity: 0.35
        })
      );
      arch.position.set(xPos, 2.2, -5.8);
      this.scene.add(arch);
    });
  }

  _buildStoreDecorations(theme) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.85, roughness: 0.22 });

    const createClothesRack = (x, z, rotY) => {
      const rackGroup = new THREE.Group();
      rackGroup.position.set(x, 0, z);
      rackGroup.rotation.y = rotY;

      const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.4, 12), goldMat);
      barTop.rotation.z = Math.PI / 2;
      barTop.position.y = 1.65;
      rackGroup.add(barTop);

      [-1.15, 1.15].forEach(px => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.65, 12), goldMat);
        leg.position.set(px, 0.825, 0);
        rackGroup.add(leg);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.58), goldMat);
        foot.position.set(px, 0.02, 0);
        rackGroup.add(foot);
      });

      const rackColors = [0xff4d6d, 0xffb703, 0x00bbf9, 0x9b5de5, 0x00f5d4, 0xf15bb5, 0xfee440];
      for (let i = 0; i < 9; i++) {
        const clothMat = new THREE.MeshStandardMaterial({
          color: rackColors[i % rackColors.length],
          roughness: 0.65,
          bumpMap: this.fabricBumpTex,
          bumpScale: 0.004
        });
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.86, 0.45), clothMat);
        cloth.position.set(-0.9 + i * 0.22, 1.18, 0);
        cloth.castShadow = true;
        rackGroup.add(cloth);
      }
      this.scene.add(rackGroup);
    };

    createClothesRack(-7.2, -3.2, 0.45);
    createClothesRack(7.2, -3.2, -0.45);
    createClothesRack(-7.5, 2.2, 1.2);
    createClothesRack(7.5, 2.2, -1.2);

    const createMirror = (x, z, rotY) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(x, 0, z);
      mGroup.rotation.y = rotY;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.4, 0.08), goldMat);
      frame.position.y = 1.3;
      mGroup.add(frame);

      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 2.25),
        new THREE.MeshStandardMaterial({ color: 0xe6f7ff, metalness: 0.9, roughness: 0.08 })
      );
      glass.position.set(0, 1.3, 0.045);
      mGroup.add(glass);
      this.scene.add(mGroup);
    };

    createMirror(-5.8, -5.6, 0.25);
    createMirror(5.8, -5.6, -0.25);

    const createPlant = (x, z, potColor) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(x, 0, z);

      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.22, 0.48, 24),
        new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.4 })
      );
      pot.position.y = 0.24;
      pot.castShadow = true;
      pGroup.add(pot);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.48 });
      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), leafMat);
        leaf.scale.set(0.55, 1.5, 0.55);
        const angle = (i / 6) * Math.PI * 2;
        leaf.position.set(Math.cos(angle) * 0.16, 0.7 + (i % 2) * 0.14, Math.sin(angle) * 0.16);
        leaf.rotation.z = Math.cos(angle) * 0.35;
        leaf.rotation.x = Math.sin(angle) * 0.35;
        pGroup.add(leaf);
      }
      this.scene.add(pGroup);
    };

    createPlant(-8.2, -5.2, 0xff6b81);
    createPlant(8.2, -5.2, 0x38bdf8);
    createPlant(-4.3, -5.7, 0xfbbf24);
    createPlant(4.3, -5.7, 0xa78bfa);

    const pouf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.4, 32),
      new THREE.MeshStandardMaterial({ color: theme.neonColor, roughness: 0.8 })
    );
    pouf.position.set(0, 0.2, 2.3);
    pouf.castShadow = true;
    this.scene.add(pouf);
  }

  /**
   * Genera los parámetros anatómicos exactos según género, silueta, estatura y peso
   * para que tanto el cuerpo del maniquí como la ropa compartan la misma geometría base.
   */
  _computeAnatomyParams(profile) {
    const isFem = profile.gender === "femenino";
    const isMasc = profile.gender === "masculino";

    const heightM = profile.height / 100;
    const bmi = profile.weight / (heightM * heightM);
    const massFactor = THREE.MathUtils.clamp(bmi / 22.0, 0.86, 1.28);

    // Radios anatómicos base (en metros, altura total del cuerpo ~1.72m antes de escalar)
    let shoulderR = isMasc ? 0.195 : isFem ? 0.158 : 0.175;
    let chestR = isMasc ? 0.178 : isFem ? 0.156 : 0.164;
    let bustDepth = isFem ? 1.08 : 0.94;
    let waistR = isMasc ? 0.148 : isFem ? 0.118 : 0.132;
    let hipR = isMasc ? 0.158 : isFem ? 0.174 : 0.164;

    if (profile.bodyType === "triangulo") {
      hipR *= 1.1;
      shoulderR *= 0.95;
    } else if (profile.bodyType === "triangulo-inv") {
      shoulderR *= 1.1;
      hipR *= 0.95;
    } else if (profile.bodyType === "rectangulo") {
      waistR *= 1.12;
    } else if (profile.bodyType === "ovalado") {
      waistR *= 1.22;
      chestR *= 1.12;
      hipR *= 1.1;
    }

    shoulderR *= Math.sqrt(massFactor);
    chestR *= Math.sqrt(massFactor);
    waistR *= massFactor;
    hipR *= Math.sqrt(massFactor);

    return {
      isFem,
      isMasc,
      massFactor,
      shoulderR,
      chestR,
      bustDepth,
      waistR,
      hipR,
      thighR: hipR * 0.51,
      kneeR: hipR * 0.34,
      calfR: hipR * 0.37,
      ankleR: hipR * 0.22
    };
  }

  /**
   * Construye un perfil LatheGeometry suave con deformación frontal/posterior natural
   * (pecho, abdomen, curvatura lumbar y glúteos) para realismo humano.
   */
  _createSculptedTorsoGeometry(points, depthScale, bustBoost = 0, gluteBoost = 0) {
    const geo = new THREE.LatheGeometry(points, 40);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i) * depthScale;

      // Esculpido pectoral/busto frontal (y entre 1.24 y 1.44)
      if (z > 0 && y > 1.22 && y < 1.46) {
        const bustFactor = Math.sin(((y - 1.22) / 0.24) * Math.PI);
        z += bustBoost * bustFactor * (1 - Math.min(1, Math.abs(x) / 0.16) * 0.35);
      }

      // Esculpido glúteo posterior (y entre 0.82 y 1.04)
      if (z < 0 && y > 0.80 && y < 1.05) {
        const gluteFactor = Math.sin(((y - 0.80) / 0.25) * Math.PI);
        z -= gluteBoost * gluteFactor;
      }

      // Curvatura lumbar natural en espalda baja (y entre 1.03 y 1.20)
      if (z < 0 && y > 1.02 && y < 1.22) {
        const lumbar = Math.sin(((y - 1.02) / 0.20) * Math.PI);
        z += 0.016 * lumbar;
      }

      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _createRealisticMannequin(outfit, profile, theme, pos) {
    const group = new THREE.Group();
    group.position.set(pos.x, 0, pos.z);
    group.rotation.y = pos.rotY;

    // Pedestal elegante de madera clara y latón cepillado
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.72, 0.12, 48),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.12 })
    );
    pedestal.position.y = 0.06;
    pedestal.receiveShadow = true;
    pedestal.castShadow = true;
    group.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.02, 16, 64),
      new THREE.MeshStandardMaterial({
        color: theme.neonColor,
        emissive: theme.neonColor,
        emissiveIntensity: 0.55
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    group.add(ring);

    // Escala real según estatura del usuario
    const heightScale = THREE.MathUtils.clamp(profile.height / 170, 0.86, 1.18);
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = 0.12;
    bodyRoot.scale.set(heightScale, heightScale, heightScale);
    group.add(bodyRoot);

    const anatomy = this._computeAnatomyParams(profile);

    // Material de piel realista con brillo satinado natural (subsurface look)
    const skinHexMap = {
      "clara-fria": 0xf5d0c0,
      "clara-calida": 0xf0c49e,
      "media-calida": 0xd49666,
      "media-oliva": 0xb88458,
      "oscura-calida": 0x824a21,
      "oscura-fria": 0x4d2c1b
    };
    const skinColor = skinHexMap[profile.skinTone] || 0xeec4b0;
    const skinMat = new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.42,
      metalness: 0.04
    });

    // 1. TORSO ANATÓMICO ESCULPIDO (Cuello, clavículas, pecho, cintura, caderas)
    const torsoPoints = [
      new THREE.Vector2(0.0, 0.82),
      new THREE.Vector2(anatomy.hipR * 0.85, 0.83),
      new THREE.Vector2(anatomy.hipR * 1.02, 0.92), // Cadera máxima
      new THREE.Vector2(anatomy.hipR * 0.94, 1.01), // Pelvis alta
      new THREE.Vector2(anatomy.waistR, 1.11),        // Cintura anatómica
      new THREE.Vector2(anatomy.waistR * 1.06, 1.19), // Costillas bajas
      new THREE.Vector2(anatomy.chestR, 1.31),        // Pecho / Torso medio
      new THREE.Vector2(anatomy.shoulderR, 1.44),     // Línea de hombros / clavícula
      new THREE.Vector2(anatomy.shoulderR * 0.55, 1.49), // Trapecio
      new THREE.Vector2(0.054, 1.53),                 // Base del cuello
      new THREE.Vector2(0.048, 1.62),                 // Cuello medio
      new THREE.Vector2(0.052, 1.66),                 // Unión mandibular
      new THREE.Vector2(0.0, 1.66)
    ];

    const torsoGeo = this._createSculptedTorsoGeometry(
      torsoPoints,
      0.74,
      anatomy.isFem ? 0.036 : 0.014,
      anatomy.isFem ? 0.034 : 0.02
    );
    const torsoMesh = new THREE.Mesh(torsoGeo, skinMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    bodyRoot.add(torsoMesh);

    // 2. CABEZA HUMANA REALISTA CON RASGOS ESCULPIDOS, OJOS Y CABELLO
    this._buildRealisticHead(bodyRoot, skinMat, profile);

    // 3. PIERNAS ANATÓMICAS REALISTAS (Muslos, rodillas, pantorrillas, tobillos y pies)
    const hipOffset = anatomy.hipR * 0.52;
    [-1, 1].forEach(side => {
      const legPoints = [
        new THREE.Vector2(0.0, 0.06),
        new THREE.Vector2(anatomy.ankleR, 0.08),
        new THREE.Vector2(anatomy.ankleR * 1.05, 0.14),
        new THREE.Vector2(anatomy.calfR, 0.30),        // Pantorrilla muscular
        new THREE.Vector2(anatomy.kneeR, 0.46),        // Rodilla
        new THREE.Vector2(anatomy.thighR * 0.84, 0.62), // Muslo medio
        new THREE.Vector2(anatomy.thighR, 0.82),        // Muslo superior
        new THREE.Vector2(0.0, 0.86)
      ];
      const legGeo = new THREE.LatheGeometry(legPoints, 28);
      const legMesh = new THREE.Mesh(legGeo, skinMat);
      legMesh.position.set(side * hipOffset, 0, 0);
      legMesh.castShadow = true;
      legMesh.receiveShadow = true;
      bodyRoot.add(legMesh);

      // Pie anatómico
      const footGeo = new THREE.SphereGeometry(0.046, 18, 18);
      footGeo.scale(0.95, 0.65, 2.35);
      const footMesh = new THREE.Mesh(footGeo, skinMat);
      footMesh.position.set(side * hipOffset, 0.032, 0.045);
      footMesh.castShadow = true;
      bodyRoot.add(footMesh);
    });

    // 4. BRAZOS ANATÓMICOS ARTICULADOS (Hombro deltoides, bíceps, codo, antebrazo, muñeca y mano)
    [-1, 1].forEach(side => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * (anatomy.shoulderR + 0.015), 1.43, 0);
      armGroup.rotation.z = side * -0.11;
      armGroup.rotation.x = 0.04;

      // Hombro redondeado (deltoides)
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), skinMat);
      shoulderCap.castShadow = true;
      armGroup.add(shoulderCap);

      // Brazo y antebrazo esculpidos en una sola pieza continua
      const armPoints = [
        new THREE.Vector2(0.0, -0.56),
        new THREE.Vector2(0.025, -0.55), // Muñeca
        new THREE.Vector2(0.036, -0.40), // Antebrazo muscular
        new THREE.Vector2(0.034, -0.28), // Codo
        new THREE.Vector2(0.044, -0.14), // Bíceps
        new THREE.Vector2(0.048, 0.0),
        new THREE.Vector2(0.0, 0.0)
      ];
      const armGeo = new THREE.LatheGeometry(armPoints, 20);
      const armMesh = new THREE.Mesh(armGeo, skinMat);
      armMesh.castShadow = true;
      armGroup.add(armMesh);

      // Mano estilizada realista
      const handGeo = new THREE.SphereGeometry(0.034, 16, 16);
      handGeo.scale(0.65, 1.55, 0.95);
      const handMesh = new THREE.Mesh(handGeo, skinMat);
      handMesh.position.set(0, -0.60, 0.01);
      handMesh.castShadow = true;
      armGroup.add(handMesh);

      bodyRoot.add(armGroup);
    });

    // Contenedores de prendas entalladas a la anatomía
    const topContainer = new THREE.Group();
    const bottomContainer = new THREE.Group();
    const shoesContainer = new THREE.Group();
    bodyRoot.add(topContainer);
    bodyRoot.add(bottomContainer);
    bodyRoot.add(shoesContainer);

    const mannequinData = {
      id: outfit.id,
      group,
      bodyRoot,
      ring,
      anatomy,
      profile,
      topContainer,
      bottomContainer,
      shoesContainer,
      outfit
    };

    this.updateMannequinOutfit(mannequinData, outfit);

    group.traverse(child => {
      if (child.isMesh) {
        child.userData.mannequinId = outfit.id;
        this.clickableMeshes.push(child);
      }
    });

    this.scene.add(group);
    return mannequinData;
  }

  _buildRealisticHead(bodyRoot, skinMat, profile) {
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.75, 0.008);

    // Cráneo y mandíbula esculpidos (óvalo facial realista)
    const craniumGeo = new THREE.SphereGeometry(0.105, 32, 32);
    craniumGeo.scale(0.86, 1.16, 0.96);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Mentón suavizado
    const chinGeo = new THREE.SphereGeometry(0.048, 20, 20);
    chinGeo.scale(0.88, 0.95, 0.9);
    const chin = new THREE.Mesh(chinGeo, skinMat);
    chin.position.set(0, -0.088, 0.038);
    headGroup.add(chin);

    // Nariz esculpida
    const noseGeo = new THREE.ConeGeometry(0.015, 0.042, 16);
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, -0.012, 0.102);
    nose.rotation.x = 0.25;
    headGroup.add(nose);

    // Ojos realistas con el color seleccionado por el usuario
    const eyeHexMap = {
      "marron-oscuro": 0x2b1810,
      "miel-avellana": 0x8c5828,
      "verde": 0x2e6f40,
      "azul-gris": 0x3b6e8c
    };
    const irisColor = eyeHexMap[profile.eyeColor] || 0x2b1810;

    [-0.034, 0.034].forEach(ex => {
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.014, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.15 })
      );
      sclera.scale.set(1.15, 0.72, 0.7);
      sclera.position.set(ex, 0.012, 0.088);
      headGroup.add(sclera);

      const iris = new THREE.Mesh(
        new THREE.SphereGeometry(0.0085, 14, 14),
        new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.1 })
      );
      iris.position.set(ex, 0.012, 0.095);
      headGroup.add(iris);
    });

    // Labios suaves naturales
    const lipsMat = new THREE.MeshStandardMaterial({ color: 0xc97b78, roughness: 0.45 });
    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), lipsMat);
    lips.scale.set(1.35, 0.42, 0.55);
    lips.position.set(0, -0.052, 0.092);
    headGroup.add(lips);

    // Cabello esculpido realista según género y color de cabello del usuario
    const hairHexMap = {
      "negro": 0x16151a,
      "castano-calido": 0x4a2c18,
      "rubio": 0xd4b06a,
      "cobrizo": 0x8f3319
    };
    const hairMat = new THREE.MeshStandardMaterial({
      color: hairHexMap[profile.hairColor] || 0x16151a,
      roughness: 0.55
    });

    // Casquete superior de cabello
    const hairCapGeo = new THREE.SphereGeometry(0.111, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.62);
    hairCapGeo.scale(0.89, 1.15, 1.0);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.006, -0.008);
    hairCap.rotation.x = -0.18;
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    if (profile.gender === "femenino") {
      // Melena elegante caída sobre los hombros
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.34, 24), hairMat);
      backHair.scale.set(0.95, 1, 0.65);
      backHair.position.set(0, -0.14, -0.048);
      backHair.castShadow = true;
      headGroup.add(backHair);
    }

    bodyRoot.add(headGroup);
  }

  /**
   * Viste al maniquí generando prendas que envuelven exactamente los mismos puntos anatómicos
   * con holgura realista (+7mm a +14mm) para que la ropa quede entallada al cuerpo real.
   */
  updateMannequinOutfit(mannequinData, outfit) {
    mannequinData.outfit = outfit;
    const { topContainer, bottomContainer, shoesContainer, anatomy } = mannequinData;

    [topContainer, bottomContainer, shoesContainer].forEach(c => {
      while (c.children.length > 0) c.remove(c.children[0]);
    });

    const topMat = new THREE.MeshStandardMaterial({
      color: outfit.topColor,
      roughness: 0.62,
      bumpMap: this.fabricBumpTex,
      bumpScale: 0.004
    });
    const bottomMat = new THREE.MeshStandardMaterial({
      color: outfit.bottomColor,
      roughness: 0.68,
      bumpMap: this.fabricBumpTex,
      bumpScale: 0.005
    });
    const shoesMat = new THREE.MeshStandardMaterial({
      color: outfit.shoesColor,
      roughness: 0.32,
      metalness: 0.08
    });

    const ease = 0.009; // Holgura realista de la tela sobre la piel

    // ================= 1. PRENDA SUPERIOR ENTALLADA =================
    if (outfit.topStyle === "crop") {
      const cropPoints = [
        new THREE.Vector2(0.0, 1.20),
        new THREE.Vector2(anatomy.waistR * 1.07 + ease, 1.20),
        new THREE.Vector2(anatomy.chestR + ease, 1.32),
        new THREE.Vector2(anatomy.shoulderR * 0.94 + ease, 1.43),
        new THREE.Vector2(0.085, 1.45),
        new THREE.Vector2(0.0, 1.45)
      ];
      const cropGeo = this._createSculptedTorsoGeometry(
        cropPoints,
        0.76,
        anatomy.isFem ? 0.038 : 0.015,
        0
      );
      const cropMesh = new THREE.Mesh(cropGeo, topMat);
      cropMesh.castShadow = true;
      topContainer.add(cropMesh);
    } else if (outfit.topStyle === "blazer") {
      // Camisa interior blanca/marfil impecable
      const innerShirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
      const innerPoints = [
        new THREE.Vector2(0.0, 1.06),
        new THREE.Vector2(anatomy.waistR + 0.005, 1.11),
        new THREE.Vector2(anatomy.chestR + 0.005, 1.31),
        new THREE.Vector2(anatomy.shoulderR * 0.95, 1.44),
        new THREE.Vector2(0.06, 1.49),
        new THREE.Vector2(0.0, 1.49)
      ];
      const innerGeo = this._createSculptedTorsoGeometry(
        innerPoints,
        0.75,
        anatomy.isFem ? 0.035 : 0.014,
        0
      );
      topContainer.add(new THREE.Mesh(innerGeo, innerShirtMat));

      // Cuerpo del Blazer Sastre estructurado que cae hasta la cadera alta
      const blazerEase = 0.015;
      const blazerPoints = [
        new THREE.Vector2(0.0, 0.94),
        new THREE.Vector2(anatomy.hipR * 1.01 + blazerEase, 0.94),
        new THREE.Vector2(anatomy.waistR + blazerEase, 1.11),
        new THREE.Vector2(anatomy.chestR + blazerEase, 1.31),
        new THREE.Vector2(anatomy.shoulderR + blazerEase, 1.445),
        new THREE.Vector2(0.068, 1.495),
        new THREE.Vector2(0.0, 1.495)
      ];
      const blazerGeo = this._createSculptedTorsoGeometry(
        blazerPoints,
        0.78,
        anatomy.isFem ? 0.036 : 0.015,
        anatomy.isFem ? 0.025 : 0.015
      );
      const blazerMesh = new THREE.Mesh(blazerGeo, topMat);
      blazerMesh.castShadow = true;
      topContainer.add(blazerMesh);

      // Solapas frontales del blazer
      [-1, 1].forEach(s => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.02), topMat);
        lapel.position.set(s * 0.042, 1.34, anatomy.chestR * 0.78 + 0.012);
        lapel.rotation.z = s * -0.18;
        lapel.rotation.y = s * 0.25;
        topContainer.add(lapel);

        // Mangas sastre entalladas al brazo
        const sleeveGroup = new THREE.Group();
        sleeveGroup.position.set(s * (anatomy.shoulderR + 0.015), 1.43, 0);
        sleeveGroup.rotation.z = s * -0.11;
        sleeveGroup.rotation.x = 0.04;

        const sleevePoints = [
          new THREE.Vector2(0.0, -0.52),
          new THREE.Vector2(0.036, -0.52),
          new THREE.Vector2(0.045, -0.35),
          new THREE.Vector2(0.054, -0.14),
          new THREE.Vector2(0.058, 0.01),
          new THREE.Vector2(0.0, 0.02)
        ];
        const sleeveMesh = new THREE.Mesh(new THREE.LatheGeometry(sleevePoints, 20), topMat);
        sleeveMesh.castShadow = true;
        sleeveGroup.add(sleeveMesh);
        topContainer.add(sleeveGroup);
      });
    } else {
      // Camiseta anatómica o Suéter cuello alto
      const isSweater = outfit.topStyle === "sweater";
      const topEase = isSweater ? 0.012 : 0.008;
      const topPoints = [
        new THREE.Vector2(0.0, 1.03),
        new THREE.Vector2(anatomy.hipR * 0.93 + topEase, 1.03),
        new THREE.Vector2(anatomy.waistR + topEase, 1.11),
        new THREE.Vector2(anatomy.chestR + topEase, 1.31),
        new THREE.Vector2(anatomy.shoulderR + topEase, 1.44),
        new THREE.Vector2(0.062, isSweater ? 1.58 : 1.49),
        new THREE.Vector2(0.0, isSweater ? 1.58 : 1.49)
      ];
      const topGeo = this._createSculptedTorsoGeometry(
        topPoints,
        0.76,
        anatomy.isFem ? 0.037 : 0.015,
        0.012
      );
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.castShadow = true;
      topContainer.add(topMesh);

      // Mangas cortas (camiseta) o largas (suéter)
      [-1, 1].forEach(s => {
        const sleeveGroup = new THREE.Group();
        sleeveGroup.position.set(s * (anatomy.shoulderR + 0.015), 1.43, 0);
        sleeveGroup.rotation.z = s * -0.11;
        sleeveGroup.rotation.x = 0.04;

        const len = isSweater ? -0.52 : -0.18;
        const rEnd = isSweater ? 0.032 : 0.049;
        const sleevePoints = [
          new THREE.Vector2(0.0, len),
          new THREE.Vector2(rEnd, len),
          new THREE.Vector2(0.053, -0.12),
          new THREE.Vector2(0.056, 0.01),
          new THREE.Vector2(0.0, 0.02)
        ];
        const sleeveMesh = new THREE.Mesh(new THREE.LatheGeometry(sleevePoints, 20), topMat);
        sleeveMesh.castShadow = true;
        sleeveGroup.add(sleeveMesh);
        topContainer.add(sleeveGroup);
      });
    }

    // ================= 2. PRENDA INFERIOR ENTALLADA =================
    const hipOffset = anatomy.hipR * 0.52;

    if (outfit.bottomStyle === "skirt") {
      // Falda midi entallada en cintura y cadera con vuelo natural hacia las rodillas
      const skirtPoints = [
        new THREE.Vector2(0.0, 0.42),
        new THREE.Vector2(anatomy.hipR * 1.38, 0.42),
        new THREE.Vector2(anatomy.hipR * 1.18, 0.68),
        new THREE.Vector2(anatomy.hipR * 1.04 + ease, 0.92),
        new THREE.Vector2(anatomy.waistR + ease, 1.09),
        new THREE.Vector2(0.0, 1.09)
      ];
      const skirtGeo = this._createSculptedTorsoGeometry(
        skirtPoints,
        0.82,
        0,
        anatomy.isFem ? 0.034 : 0.02
      );
      const skirtMesh = new THREE.Mesh(skirtGeo, bottomMat);
      skirtMesh.castShadow = true;
      bottomContainer.add(skirtMesh);
    } else {
      // Cintura y cadera del pantalón / jeans / shorts moldeados a la pelvis real
      const pelvisPoints = [
        new THREE.Vector2(0.0, 0.82),
        new THREE.Vector2(anatomy.hipR * 0.90 + ease, 0.82),
        new THREE.Vector2(anatomy.hipR * 1.03 + ease, 0.92),
        new THREE.Vector2(anatomy.waistR + ease, 1.09),
        new THREE.Vector2(0.0, 1.09)
      ];
      const pelvisGeo = this._createSculptedTorsoGeometry(
        pelvisPoints,
        0.76,
        0,
        anatomy.isFem ? 0.036 : 0.022
      );
      const pelvisMesh = new THREE.Mesh(pelvisGeo, bottomMat);
      pelvisMesh.castShadow = true;
      bottomContainer.add(pelvisMesh);

      // Perneras anatómicas (Jeans entallados, Pantalón sastre recto o Shorts)
      const isShorts = outfit.bottomStyle === "shorts";
      const isJeans = outfit.bottomStyle === "jeans";
      const legEase = isJeans ? 0.007 : 0.015;

      [-1, 1].forEach(side => {
        let legClothPoints;
        if (isShorts) {
          legClothPoints = [
            new THREE.Vector2(0.0, 0.63),
            new THREE.Vector2(anatomy.thighR * 0.92 + legEase, 0.63),
            new THREE.Vector2(anatomy.thighR + legEase, 0.83),
            new THREE.Vector2(0.0, 0.85)
          ];
        } else {
          legClothPoints = [
            new THREE.Vector2(0.0, 0.08),
            new THREE.Vector2((isJeans ? anatomy.ankleR : anatomy.calfR * 0.85) + legEase, 0.08),
            new THREE.Vector2((isJeans ? anatomy.calfR : anatomy.calfR * 1.05) + legEase, 0.30),
            new THREE.Vector2((isJeans ? anatomy.kneeR : anatomy.thighR * 0.86) + legEase, 0.46),
            new THREE.Vector2(anatomy.thighR + legEase, 0.83),
            new THREE.Vector2(0.0, 0.85)
          ];
        }
        const legClothMesh = new THREE.Mesh(new THREE.LatheGeometry(legClothPoints, 26), bottomMat);
        legClothMesh.position.set(side * hipOffset, 0, 0);
        legClothMesh.castShadow = true;
        bottomContainer.add(legClothMesh);
      });
    }

    // ================= 3. CALZADO REALISTA =================
    [-1, 1].forEach(side => {
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(side * hipOffset, 0, 0);

      // Suela del zapato
      const soleGeo = new THREE.BoxGeometry(0.095, 0.022, 0.235);
      const soleMat = new THREE.MeshStandardMaterial({
        color: outfit.shoesStyle === "sneakers" ? 0xf8fafc : 0x1e1e24,
        roughness: 0.6
      });
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, 0.011, 0.045);
      sole.castShadow = true;
      shoeGroup.add(sole);

      // Cuerpo del calzado esculpido sobre el pie
      const upperGeo = new THREE.SphereGeometry(0.05, 20, 20);
      upperGeo.scale(0.95, 0.72, 2.3);
      const upper = new THREE.Mesh(upperGeo, shoesMat);
      upper.position.set(0, 0.042, 0.045);
      upper.castShadow = true;
      shoeGroup.add(upper);

      // Caña si son botines
      if (outfit.shoesStyle === "boots") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(anatomy.ankleR + 0.008, anatomy.ankleR + 0.012, 0.14, 20),
          shoesMat
        );
        shaft.position.set(0, 0.11, 0);
        shaft.castShadow = true;
        shoeGroup.add(shaft);
      }

      shoesContainer.add(shoeGroup);
    });

    mannequinData.group.traverse(child => {
      if (child.isMesh && child.userData.mannequinId === undefined) {
        child.userData.mannequinId = outfit.id;
        this.clickableMeshes.push(child);
      }
    });
  }

  focusOnMannequin(index) {
    const m = this.mannequins[index];
    if (!m) return;

    this.mannequins.forEach((item, idx) => {
      item.ring.scale.setScalar(idx === index ? 1.1 : 1.0);
    });

    this.desiredTarget.set(m.group.position.x, 1.05, m.group.position.z);
    this.desiredSpherical.radius = 3.1;
    this.desiredSpherical.theta = m.group.rotation.y * 0.55;
    this.desiredSpherical.phi = 1.36;
  }

  toggleTurntable() {
    this.turntableMode = !this.turntableMode;
    return this.turntableMode;
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      if (!this.container.clientWidth) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    });

    const dom = this.renderer.domElement;

    dom.addEventListener("pointerdown", e => {
      this.isDragging = true;
      this.dragMoved = false;
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("pointermove", e => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;

      this.desiredSpherical.theta -= dx * 0.0065;
      this.desiredSpherical.phi = THREE.MathUtils.clamp(
        this.desiredSpherical.phi - dy * 0.0055,
        0.5,
        1.54
      );
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("pointerup", e => {
      if (this.isDragging && !this.dragMoved) {
        this._handleCanvasClick(e);
      }
      this.isDragging = false;
    });

    dom.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        this.desiredSpherical.radius = THREE.MathUtils.clamp(
          this.desiredSpherical.radius + e.deltaY * 0.0035,
          1.35,
          12.0
        );
      },
      { passive: false }
    );

    window.addEventListener("keydown", e => {
      this.keysPressed[e.key.toLowerCase()] = true;
    });

    window.addEventListener("keyup", e => {
      this.keysPressed[e.key.toLowerCase()] = false;
    });
  }

  _handleCanvasClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);

    if (hits.length > 0) {
      const mId = hits[0].object.userData.mannequinId;
      if (mId !== undefined && this.onSelectMannequin) {
        this.focusOnMannequin(mId);
        this.onSelectMannequin(mId);
      }
    }
  }

  _updateMovement() {
    const moveSpeed = 0.085;
    const forward = new THREE.Vector3(
      -Math.sin(this.camSpherical.theta),
      0,
      -Math.cos(this.camSpherical.theta)
    );
    const right = new THREE.Vector3(
      Math.cos(this.camSpherical.theta),
      0,
      -Math.sin(this.camSpherical.theta)
    );

    if (this.keysPressed["w"] || this.keysPressed["arrowup"]) {
      this.desiredTarget.addScaledVector(forward, moveSpeed);
    }
    if (this.keysPressed["s"] || this.keysPressed["arrowdown"]) {
      this.desiredTarget.addScaledVector(forward, -moveSpeed);
    }
    if (this.keysPressed["a"] || this.keysPressed["arrowleft"]) {
      this.desiredTarget.addScaledVector(right, -moveSpeed);
    }
    if (this.keysPressed["d"] || this.keysPressed["arrowright"]) {
      this.desiredTarget.addScaledVector(right, moveSpeed);
    }

    this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -7.8, 7.8);
    this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -5.0, 6.5);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    this._updateMovement();

    this.camTarget.lerp(this.desiredTarget, 0.1);
    this.camSpherical.radius += (this.desiredSpherical.radius - this.camSpherical.radius) * 0.1;
    this.camSpherical.theta += (this.desiredSpherical.theta - this.camSpherical.theta) * 0.1;
    this.camSpherical.phi += (this.desiredSpherical.phi - this.camSpherical.phi) * 0.1;

    const r = this.camSpherical.radius;
    const sinPhi = Math.sin(this.camSpherical.phi);
    this.camera.position.set(
      this.camTarget.x + r * sinPhi * Math.sin(this.camSpherical.theta),
      this.camTarget.y + r * Math.cos(this.camSpherical.phi),
      this.camTarget.z + r * sinPhi * Math.cos(this.camSpherical.theta)
    );
    this.camera.lookAt(this.camTarget);

    if (this.turntableMode) {
      this.mannequins.forEach(m => {
        m.bodyRoot.rotation.y += 0.008;
      });
    }

    this.renderer.render(this.scene, this.camera);
  }
}
