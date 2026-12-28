/* ============================================================================
 * MESIN DUNIA BUNGA 3D REAL-TIME (THREE.JS WEBGL) — OLIMIPADE 2027
 * Bunga 3D berlapis dengan kelopak melengkung volumetrik, pencahayaan lembut,
 * kelopak 3D melayang berputar di ruang X/Y/Z, kamera paralaks halus mengikuti
 * scroll & kursor — 100% seamless tanpa potongan saat scroll ke bawah!
 * ============================================================================ */

window.OLIMPIADE_FLORAL_3D = (function () {
  let activeInstance = null;

  // Geometri kelopak bunga 3D melengkung organik (cupped + arched S-curve)
  function createCurvedPetalGeometry(THREE, width = 0.52, length = 1.25, arch = 0.28, cup = 0.14) {
    const segX = 6;
    const segY = 10;
    const geo = new THREE.PlaneGeometry(width, length, segX, segY);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // v = 0 di pangkal bunga, v = 1 di ujung kelopak
      const v = (y + length * 0.5) / length;
      const u = x / (width * 0.5); // -1 .. +1

      // Bentuk siluet kelopak lotus elegan (ramping di pangkal, mekar di tengah, meruncing halus di ujung)
      const profile = Math.sin(Math.pow(v, 0.72) * Math.PI);
      const newX = x * (0.22 + profile * 0.92);
      const newY = v * length;

      // Lengkungan 3D ke belakang (arch) + cekungan kelopak (cup)
      const curveArch = Math.sin(v * Math.PI * 0.92) * arch - Math.pow(v, 2.2) * (arch * 0.65);
      const curveCup = (1 - u * u) * cup * Math.sin(v * Math.PI);
      const newZ = curveArch + curveCup;

      pos.setXYZ(i, newX, newY, newZ);
    }

    geo.computeVertexNormals();
    return geo;
  }

  // Geometri daun tropis 3D melengkung
  function createLeafGeometry(THREE) {
    return createCurvedPetalGeometry(THREE, 0.62, 1.55, 0.22, 0.1);
  }

  // Membuat 1 Bunga Karnaval Lotus/Dahlia 3D utuh berlapis 3 tingkat + daun + putik bercahaya
  function create3DFlower(THREE, sharedGeos, palette, scale = 1) {
    const group = new THREE.Group();

    const makeMat = (hex, rough = 0.42, emissiveHex = 0x000000, emInt = 0) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: rough,
        metalness: 0.04,
        side: THREE.DoubleSide,
        emissive: emissiveHex,
        emissiveIntensity: emInt,
      });

    const outerMat = makeMat(palette.outer, 0.44, palette.outer, 0.08);
    const midMat = makeMat(palette.mid, 0.4, palette.mid, 0.1);
    const innerMat = makeMat(palette.inner, 0.36, palette.inner, 0.14);
    const leafMat = makeMat(palette.leaf, 0.48, palette.leaf, 0.04);
    const coreMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      roughness: 0.32,
      metalness: 0.12,
      emissive: palette.core,
      emissiveIntensity: 0.18,
    });
    const stamenMat = new THREE.MeshStandardMaterial({
      color: 0xffe484,
      roughness: 0.25,
      metalness: 0.2,
      emissive: 0xffc857,
      emissiveIntensity: 0.35,
    });

    // 4 Daun Tropis di belakang kelopak
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(sharedGeos.leaf, leafMat);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      leaf.rotation.z = a;
      leaf.rotation.x = 0.42;
      leaf.position.z = -0.16;
      leaf.scale.set(1.05, 1.05, 1);
      group.add(leaf);
    }

    // Ring Luar (8 kelopak besar mekar)
    const outerRing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(sharedGeos.petalOuter, outerMat);
      const a = (i / 8) * Math.PI * 2;
      const holder = new THREE.Group();
      holder.rotation.z = a;
      p.rotation.x = 0.34;
      holder.add(p);
      outerRing.add(holder);
    }
    group.add(outerRing);

    // Ring Tengah (8 kelopak agak tegak, offset 22.5 deg)
    const midRing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(sharedGeos.petalMid, midMat);
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const holder = new THREE.Group();
      holder.rotation.z = a;
      p.rotation.x = 0.56;
      p.position.z = 0.07;
      holder.add(p);
      midRing.add(holder);
    }
    group.add(midRing);

    // Ring Dalam (6 kelopak kuncup lembut)
    const innerRing = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(sharedGeos.petalInner, innerMat);
      const a = (i / 6) * Math.PI * 2;
      const holder = new THREE.Group();
      holder.rotation.z = a;
      p.rotation.x = 0.84;
      p.position.z = 0.13;
      holder.add(p);
      innerRing.add(holder);
    }
    group.add(innerRing);

    // Inti Kubah + Putik Emas 3D
    const core = new THREE.Mesh(sharedGeos.coreSphere, coreMat);
    core.scale.set(1, 1, 0.55);
    core.position.z = 0.14;
    group.add(core);

    for (let i = 0; i < 7; i++) {
      const dot = new THREE.Mesh(sharedGeos.stamenDot, stamenMat);
      const a = (i / 7) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.16;
      dot.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.27);
      group.add(dot);
    }

    group.scale.setScalar(scale);
    group.userData = { outerRing, midRing, innerRing, baseScale: scale };
    return group;
  }

  function init(containerId) {
    if (!window.THREE) return null;
    const container = document.getElementById(containerId);
    if (!container) return null;

    const THREE = window.THREE;
    const width = window.innerWidth;
    const height = window.innerHeight;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.domElement.className = 'floral-3d-webgl-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0, 12.5);

    // Pencahayaan Studio 3D Lembut & Hangat (Calm Sunlit Botanical)
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xd8c3fa, 1.08);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.15);
    sunLight.position.set(6, 9, 10);
    scene.add(sunLight);

    const roseRim = new THREE.DirectionalLight(0xff8ec2, 0.62);
    roseRim.position.set(-8, -4, 6);
    scene.add(roseRim);

    const tealFill = new THREE.PointLight(0x52e5d4, 0.45, 28);
    tealFill.position.set(5, -6, 5);
    scene.add(tealFill);

    // Shared 3D Geometries (super hemat memori GPU & 60 FPS mulus!)
    const sharedGeos = {
      petalOuter: createCurvedPetalGeometry(THREE, 0.62, 1.38, 0.34, 0.16),
      petalMid: createCurvedPetalGeometry(THREE, 0.48, 1.02, 0.28, 0.14),
      petalInner: createCurvedPetalGeometry(THREE, 0.36, 0.72, 0.22, 0.12),
      leaf: createLeafGeometry(THREE),
      coreSphere: new THREE.SphereGeometry(0.28, 16, 12),
      stamenDot: new THREE.SphereGeometry(0.052, 8, 8),
      driftingPetal: createCurvedPetalGeometry(THREE, 0.24, 0.48, 0.12, 0.08),
      sparkleDot: new THREE.OctahedronGeometry(0.065, 0),
    };

    const palettes = [
      { outer: 0xec5b91, mid: 0xffbc5e, inner: 0xfff09e, core: 0x5c35b5, leaf: 0x38bfa8 },
      { outer: 0x8a61d8, mid: 0xf47ea9, inner: 0xffe6a3, core: 0xf59e0b, leaf: 0x43c8b7 },
      { outer: 0xf59a4d, mid: 0xffe07d, inner: 0xfff8d6, core: 0xd83b74, leaf: 0x32b5a4 },
      { outer: 0x45c4b6, mid: 0xb998f8, inner: 0xfff4c4, core: 0x5b37b7, leaf: 0x76dbd0 },
    ];

    // 8 Bunga 3D Volumetrik di sisi kiri & kanan pada kedalaman Z berbeda (area tengah tetap bersih & calm!)
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const flowerSpecs = [
      { x: -7.1, y: 3.4, z: -1.8, s: 1.25, rx: 0.22, ry: 0.34, pal: 0, speed: 0.55 },
      { x: -8.3, y: 1.2, z: -4.2, s: 0.92, rx: -0.1, ry: 0.42, pal: 1, speed: 0.48 },
      { x: 7.2, y: 3.1, z: -2.0, s: 1.28, rx: 0.18, ry: -0.38, pal: 2, speed: 0.52 },
      { x: 8.4, y: 0.6, z: -4.5, s: 0.96, rx: -0.15, ry: -0.44, pal: 0, speed: 0.6 },
      { x: -7.4, y: -3.2, z: -1.6, s: 1.32, rx: -0.24, ry: 0.32, pal: 1, speed: 0.5 },
      { x: -5.6, y: -4.6, z: -5.0, s: 0.88, rx: -0.2, ry: 0.22, pal: 3, speed: 0.62 },
      { x: 7.4, y: -3.3, z: -1.9, s: 1.26, rx: -0.22, ry: -0.35, pal: 0, speed: 0.54 },
      { x: 5.8, y: -4.8, z: -5.2, s: 0.9, rx: -0.18, ry: -0.25, pal: 2, speed: 0.58 },
    ];

    const flowers = flowerSpecs.map((sp, idx) => {
      const f = create3DFlower(THREE, sharedGeos, palettes[sp.pal], sp.s);
      f.position.set(sp.x, sp.y, sp.z);
      f.rotation.set(sp.rx, sp.ry, idx * 0.4);
      f.userData.baseX = sp.x;
      f.userData.baseY = sp.y;
      f.userData.baseZ = sp.z;
      f.userData.baseRx = sp.rx;
      f.userData.baseRy = sp.ry;
      f.userData.speed = sp.speed;
      f.userData.phase = idx * 1.15;
      worldGroup.add(f);
      return f;
    });

    // 32 Kelopak Bunga 3D Melayang & Berputar Halus dalam Ruang 3D
    const petalColors = [0xf279a6, 0xffc166, 0xa886eb, 0x52d1c3, 0xff9e7d, 0xffe484];
    const petalMats = petalColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.42,
          metalness: 0.04,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        })
    );

    const petals = [];
    const petalCount = window.innerWidth < 768 ? 18 : 32;
    for (let i = 0; i < petalCount; i++) {
      const mesh = new THREE.Mesh(sharedGeos.driftingPetal, petalMats[i % petalMats.length]);
      const px = (Math.random() - 0.5) * 19;
      const py = (Math.random() - 0.5) * 13;
      const pz = -5.5 + Math.random() * 7.2;
      mesh.position.set(px, py, pz);
      const sc = 0.65 + Math.random() * 0.75;
      mesh.scale.setScalar(sc);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      mesh.userData = {
        vx: (Math.random() - 0.5) * 0.22 + 0.08,
        vy: -0.14 - Math.random() * 0.24,
        vz: (Math.random() - 0.5) * 0.06,
        rx: (Math.random() - 0.5) * 0.9,
        ry: (Math.random() - 0.5) * 1.1,
        rz: (Math.random() - 0.5) * 0.7,
        swayPhase: Math.random() * Math.PI * 2,
        boost: 0,
      };
      scene.add(mesh);
      petals.push(mesh);
    }

    // 38 Cahaya Serbuk Emas 3D Melayang Lembut
    const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffdf7e, transparent: true, opacity: 0.58 });
    const sparkles = [];
    const sparkleCount = window.innerWidth < 768 ? 20 : 38;
    for (let i = 0; i < sparkleCount; i++) {
      const sp = new THREE.Mesh(sharedGeos.sparkleDot, sparkleMat);
      sp.position.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12, -5 + Math.random() * 7);
      sp.scale.setScalar(0.5 + Math.random() * 0.9);
      sp.userData = {
        baseY: sp.position.y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.6,
      };
      scene.add(sp);
      sparkles.push(sp);
    }

    // Input Mouse & Scroll Parallax 3D Super Halus (Damped Lerp)
    let targetMouseX = 0;
    let targetMouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;
    let targetScrollNorm = 0;
    let curScrollNorm = 0;

    window.addEventListener(
      'pointermove',
      (e) => {
        targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );

    const updateScrollNorm = () => {
      const doc = document.documentElement;
      const maxS = Math.max(1, doc.scrollHeight - window.innerHeight);
      targetScrollNorm = Math.min(1, Math.max(0, window.scrollY / maxS));
    };
    window.addEventListener('scroll', updateScrollNorm, { passive: true });
    updateScrollNorm();

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      // Sesuaikan rentang horizontal bunga di layar sempit agar tidak menutupi teks HP
      const edgeScale = w < 720 ? 0.52 : w < 1100 ? 0.8 : 1.0;
      flowers.forEach((f) => {
        f.position.x = f.userData.baseX * edgeScale;
        f.scale.setScalar(f.userData.baseScale * (w < 720 ? 0.68 : 1));
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    onResize();

    const clock = new THREE.Clock();
    let rafId = null;

    function animate() {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // Damped Parallax Kamera 3D (Sangat halus & calm!)
      curMouseX += (targetMouseX - curMouseX) * 0.045;
      curMouseY += (targetMouseY - curMouseY) * 0.045;
      curScrollNorm += (targetScrollNorm - curScrollNorm) * 0.06;

      camera.position.x = curMouseX * 0.65;
      camera.position.y = -curMouseY * 0.42 - curScrollNorm * 1.15;
      camera.lookAt(0, -curScrollNorm * 0.75, 0);

      // Animasi Bunga 3D Mekar & Bergoyang Organik (X/Y/Z!)
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        const ud = f.userData;
        const ph = t * ud.speed + ud.phase;
        f.position.y = ud.baseY + Math.sin(ph) * 0.24 + (curScrollNorm - 0.5) * (ud.baseZ * -0.18);
        f.rotation.x = ud.baseRx + Math.sin(ph * 0.8) * 0.1;
        f.rotation.y = ud.baseRy + Math.cos(ph * 0.7) * 0.14;
        f.rotation.z += dt * (i % 2 === 0 ? 0.08 : -0.07);

        // Ring kelopak bagian dalam & tengah bernapas lembut
        const breath = 1 + Math.sin(ph * 1.4) * 0.045;
        if (ud.midRing) ud.midRing.scale.setScalar(breath);
        if (ud.innerRing) ud.innerRing.rotation.z = Math.sin(ph * 0.9) * 0.15;
      }

      // Animasi 3D Tumbling Petals
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const ud = p.userData;
        const mult = 1 + ud.boost;
        if (ud.boost > 0.01) ud.boost *= 0.96;

        p.position.x += (ud.vx + Math.sin(t * 0.9 + ud.swayPhase) * 0.18) * dt * mult;
        p.position.y += ud.vy * dt * mult;
        p.position.z += ud.vz * dt * mult;

        p.rotation.x += ud.rx * dt * mult;
        p.rotation.y += ud.ry * dt * mult;
        p.rotation.z += ud.rz * dt * mult;

        // Loop seamless saat keluar layar
        if (p.position.y < -7.2) {
          p.position.y = 7.2;
          p.position.x = (Math.random() - 0.5) * 19;
        }
        if (p.position.x > 10.5) p.position.x = -10.5;
        if (p.position.x < -10.5) p.position.x = 10.5;
      }

      // Cahaya Serbuk Emas 3D
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const ud = sp.userData;
        sp.position.y = ud.baseY + Math.sin(t * ud.speed + ud.phase) * 0.45;
        sp.rotation.y += dt * 0.8;
        sp.rotation.x += dt * 0.5;
      }

      renderer.render(scene, camera);
    }

    animate();

    activeInstance = {
      triggerCelebrationBurst() {
        petals.forEach((p) => {
          p.userData.boost = 5.5;
        });
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        renderer.dispose();
      },
    };
    return activeInstance;
  }

  function triggerCelebrationBurst() {
    if (activeInstance && activeInstance.triggerCelebrationBurst) {
      activeInstance.triggerCelebrationBurst();
    }
  }

  return { init, triggerCelebrationBurst };
})();
