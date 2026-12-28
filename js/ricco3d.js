/* ============================================================================
 * MESIN MASKOT 3D SKELETAL REAL-TIME — RICCO (THREE.JS WEBGL)
 * Gaya Stylized 3D CG ala Maskot Olimpiade Modern (Volumetrik 3D, Multi-Joint
 * Flapping Wings, Blinking 3D Eyes, Cursor Look-At, Jersey OLIMIPADE Bertekstur,
 * Bola Sepak 3D Fisika Gravitasi, Dribble Natural 5 Detik & Tendangan ke Kamera!)
 * ============================================================================ */

window.OLIMPIADE_RICCO_3D = (function () {
  // 1. Tekstur Canvas Resolusi Tinggi untuk Jersey Garis Hitam-Putih OLIMIPADE
  function createJerseyTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Dasar putih bersih dengan sedikit tekstur kain olahraga
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1024, 512);

    // Garis vertikal hitam-putih ikonik jersey Ricco
    const stripeCount = 12;
    const sw = 1024 / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      if (i % 2 === 1) {
        const grd = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
        grd.addColorStop(0, '#1B1F30');
        grd.addColorStop(0.5, '#2A3046');
        grd.addColorStop(1, '#181C2B');
        ctx.fillStyle = grd;
        ctx.fillRect(i * sw, 0, sw, 512);
      }
    }

    // Lis kerah atas & hem bawah berwarna emas-teal tipis
    ctx.fillStyle = '#191D2E';
    ctx.fillRect(0, 0, 1024, 34);
    ctx.fillStyle = '#FFB84D';
    ctx.fillRect(0, 34, 1024, 10);
    ctx.fillStyle = '#191D2E';
    ctx.fillRect(0, 476, 1024, 36);

    // Pita Horizontal Putih Tengah + Teks "OLIMIPADE" menghadap depan (u ~ 0.25 atau 0.5)
    // Di Three.js LatheGeometry / SphereGeometry, depan (+Z) berada di tengah u = 0.25 & 0.75 tergantung rotasi;
    // Kita cetak di depan & belakang agar selalu terbaca rapi saat berputar 360 derajat!
    [256, 768].forEach((cx) => {
      // Pita putih bersih
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 190, 214, 380, 92);
      ctx.strokeStyle = '#1C2135';
      ctx.lineWidth = 6;
      ctx.strokeRect(cx - 190, 214, 380, 92);

      // Teks OLIMIPADE tegas
      ctx.fillStyle = '#191E32';
      ctx.font = '900 56px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OLIMIPADE', cx, 262);

      // Emblem mini burung pelangi di dada kanan-atas
      const ex = cx + 68;
      const ey = 148;
      const rg = ctx.createLinearGradient(ex - 42, ey - 20, ex + 42, ey + 20);
      rg.addColorStop(0, '#FF3D5A');
      rg.addColorStop(0.28, '#FFC400');
      rg.addColorStop(0.55, '#00E676');
      rg.addColorStop(0.78, '#2979FF');
      rg.addColorStop(1, '#9C27B0');
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, ey, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = rg;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 20, ey + 6);
      ctx.bezierCurveTo(ex - 22, ey - 16, ex + 2, ey - 8, ex + 18, ey + 8);
      ctx.moveTo(ex + 20, ey + 6);
      ctx.bezierCurveTo(ex + 22, ey - 16, ex - 2, ey - 8, ex - 18, ey + 8);
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(ex, ey - 14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // 2. Tekstur Bola Sepak 3D Realistis (Panel Pentagon & Heksagon Kulit + Bayangan Jahitan)
  function createSoccerBallTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Kulit bola putih sedikit hangat
    const baseGrd = ctx.createLinearGradient(0, 0, 0, 512);
    baseGrd.addColorStop(0, '#F7F9FC');
    baseGrd.addColorStop(0.5, '#FFFFFF');
    baseGrd.addColorStop(1, '#E6EAF2');
    ctx.fillStyle = baseGrd;
    ctx.fillRect(0, 0, 1024, 512);

    // Garis jahitan halus heksagon di seluruh permukaan
    ctx.strokeStyle = '#C3CBD9';
    ctx.lineWidth = 4;

    function drawPentagon(cx, cy, r, rot) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      // Bayangan jahitan luar lembut
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * (r + 3);
        const py = Math.sin(a) * (r + 3);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(20, 26, 40, 0.2)';
      ctx.fill();

      // Panel kulit hitam-charcoal realistis dengan sedikit highlight
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const pg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      pg.addColorStop(0, '#3D4457');
      pg.addColorStop(0.7, '#212633');
      pg.addColorStop(1, '#141720');
      ctx.fillStyle = pg;
      ctx.fill();

      // Garis jahitan keluar ke 5 sisi
      ctx.strokeStyle = '#BCC5D6';
      ctx.lineWidth = 4.5;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * (r * 2.15), Math.sin(a) * (r * 2.15));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 12 panel pentagon terdistribusi merata (kutub atas/bawah + 2 cincin ekuator 5+5)
    drawPentagon(512, 22, 48, 0);
    drawPentagon(512, 490, 48, Math.PI);
    for (let i = 0; i < 5; i++) {
      const x1 = (i + 0.5) * (1024 / 5);
      const x2 = ((i + 1) % 5) * (1024 / 5);
      drawPentagon(x1, 178, 54, 0.2);
      drawPentagon(x2, 336, 54, Math.PI + 0.2);
    }
    drawPentagon(1024, 336, 54, Math.PI + 0.2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  // 3. Tekstur Bayangan Lantai Lembut (Soft Radial Shadow Disc)
  function createSoftShadowTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    g.addColorStop(0, 'rgba(42, 20, 88, 0.42)');
    g.addColorStop(0.55, 'rgba(42, 20, 88, 0.16)');
    g.addColorStop(1, 'rgba(42, 20, 88, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  // 4. Geometri Bulu Sayap 3D Melengkung Aerodinamis
  function createFeatherBladeGeometry(THREE, length = 0.72, width = 0.24, thickness = 0.055) {
    const geo = new THREE.SphereGeometry(0.5, 12, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i); // -0.5..0.5
      let y = pos.getY(i); // -0.5..0.5
      let z = pos.getZ(i); // -0.5..0.5

      // Geser pangkal bulu ke x=0, ujung ke x=length
      const t = x + 0.5; // 0..1
      const taper = Math.sin(Math.pow(t, 0.65) * Math.PI);
      const nx = t * length;
      const ny = y * width * (0.35 + taper * 0.85) + Math.sin(t * Math.PI) * 0.05;
      const nz = z * thickness * (0.4 + taper * 0.6) - Math.pow(t, 1.8) * 0.07;
      pos.setXYZ(i, nx, ny, nz);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 5. Merakit Rangka 3D Lengkap Maskot RICCO (Burung Macaw Volumetrik Stylized 3D CG)
  function buildRiccoCharacter(THREE) {
    const root = new THREE.Group();

    // Material Stylized 3D CG (Lembut, Bervolume, dengan Sedikit Rim Emissive ala Miraitowa!)
    const matRed = new THREE.MeshStandardMaterial({ color: 0xe63737, roughness: 0.42, metalness: 0.04, emissive: 0x3b0808, emissiveIntensity: 0.12 });
    const matRedDark = new THREE.MeshStandardMaterial({ color: 0xc42126, roughness: 0.48, metalness: 0.04 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.36, metalness: 0.02 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xffc029, roughness: 0.36, metalness: 0.08, emissive: 0x402600, emissiveIntensity: 0.1 });
    const matBlue = new THREE.MeshStandardMaterial({ color: 0x1976d2, roughness: 0.38, metalness: 0.08, emissive: 0x061f4a, emissiveIntensity: 0.15 });
    const matBlueBright = new THREE.MeshStandardMaterial({ color: 0x29a6f6, roughness: 0.35, metalness: 0.08 });
    const matBeak = new THREE.MeshStandardMaterial({ color: 0x2c3548, roughness: 0.3, metalness: 0.18 });
    const matBeakInside = new THREE.MeshStandardMaterial({ color: 0xd94b6a, roughness: 0.45 });
    const matIris = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.14, metalness: 0.15, emissive: 0x1e3a8a, emissiveIntensity: 0.35 });
    const matPupil = new THREE.MeshStandardMaterial({ color: 0x0f1221, roughness: 0.08, metalness: 0.25 });
    const matHighlight = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const matBlush = new THREE.MeshBasicMaterial({ color: 0xff8fab, transparent: true, opacity: 0.48 });

    const jerseyTex = createJerseyTexture(THREE);
    const matJersey = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.52, metalness: 0.03 });

    // --- BODY PIVOT (Pusat Lompatan, Pernapasan & Squash-Stretch) ---
    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 1.38, 0);
    root.add(bodyPivot);

    // 1. TORSO VOLUMETRIK (LatheGeometry — Berbentuk Atletis & Bulat Halus)
    const torsoPts = [
      new THREE.Vector2(0.01, -0.68),
      new THREE.Vector2(0.38, -0.64),
      new THREE.Vector2(0.58, -0.42),
      new THREE.Vector2(0.64, -0.05),
      new THREE.Vector2(0.58, 0.34),
      new THREE.Vector2(0.42, 0.58),
      new THREE.Vector2(0.24, 0.68),
      new THREE.Vector2(0.01, 0.7),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
    const torsoMesh = new THREE.Mesh(torsoGeo, matJersey);
    torsoMesh.scale.set(1.02, 1.0, 0.92);
    torsoMesh.rotation.y = -Math.PI / 2; // Arahkan teks OLIMIPADE tepat menghadap kamera (+Z)
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    bodyPivot.add(torsoMesh);

    // Kerah leher atletis
    const collarGeo = new THREE.TorusGeometry(0.36, 0.055, 12, 28);
    const collar = new THREE.Mesh(collarGeo, matBeak);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.58, 0.02);
    bodyPivot.add(collar);

    // 2. LEHER & KEPALA 3D MACAW EKSPRESIF (Mengikuti Kursor & Berkedip!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.94, 0.04);
    bodyPivot.add(headPivot);

    // Bola kepala Macaw merah organik
    const headMain = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 26), matRed);
    headMain.scale.set(1.06, 0.98, 0.98);
    headMain.castShadow = true;
    headPivot.add(headMain);

    // Pipi Putih Macaw Volumetrik (Kiri & Kanan menyatu lembut)
    const cheekGeo = new THREE.SphereGeometry(0.45, 24, 20);
    const cheekL = new THREE.Mesh(cheekGeo, matWhite);
    cheekL.position.set(-0.24, -0.08, 0.33);
    cheekL.scale.set(0.95, 0.92, 0.78);
    headPivot.add(cheekL);

    const cheekR = new THREE.Mesh(cheekGeo, matWhite);
    cheekR.position.set(0.24, -0.08, 0.33);
    cheekR.scale.set(0.95, 0.92, 0.78);
    headPivot.add(cheekR);

    // Dagu putih bawah menyambung
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), matWhite);
    chin.position.set(0, -0.24, 0.38);
    chin.scale.set(1.1, 0.78, 0.75);
    headPivot.add(chin);

    // Rumbai bulu pipi samping merah (memberi siluet karakter hidup!)
    const tuftGeo = createFeatherBladeGeometry(THREE, 0.32, 0.14, 0.07);
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 2; k++) {
        const tuft = new THREE.Mesh(tuftGeo, matRed);
        tuft.position.set(side * 0.56, -0.14 - k * 0.12, 0.06);
        tuft.rotation.set(0, side > 0 ? -0.3 : Math.PI + 0.3, side * (-0.35 - k * 0.25));
        headPivot.add(tuft);
      }
    });

    // Jambul Kembar Melengkung Merah di Atas Kepala (Bergoyang Secondary Motion!)
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 0.58, 0.02);
    headPivot.add(crestGroup);

    const crestSpecs = [
      { l: 0.56, w: 0.2, x: -0.06, z: 0.06, rz: 1.72, ry: 0.18 },
      { l: 0.64, w: 0.22, x: 0.04, z: -0.02, rz: 1.38, ry: -0.15 },
      { l: 0.44, w: 0.16, x: 0.12, z: -0.08, rz: 1.05, ry: -0.35 },
    ];
    crestSpecs.forEach((cs) => {
      const fGeo = createFeatherBladeGeometry(THREE, cs.l, cs.w, 0.09);
      const fm = new THREE.Mesh(fGeo, matRed);
      fm.position.set(cs.x, -0.05, cs.z);
      fm.rotation.set(0.15, cs.ry, cs.rz);
      crestGroup.add(fm);
    });

    // MATA 3D ANIME/MIRAITOWA BERBINAR + KELOPAK KEDIPAN NATURAL
    function createExpressiveEye(side) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.25, 0.07, 0.58);
      eyeGroup.rotation.y = side * 0.22;

      // Sklera putih besar mengilap
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 18), matWhite);
      sclera.scale.set(0.92, 1.15, 0.65);
      eyeGroup.add(sclera);

      // Iris biru berkilau
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 16), matIris);
      iris.position.set(-side * 0.015, -0.01, 0.068);
      iris.scale.set(0.95, 1.12, 0.55);
      eyeGroup.add(iris);

      // Pupil dalam
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 14), matPupil);
      pupil.position.set(-side * 0.018, -0.012, 0.098);
      pupil.scale.set(0.92, 1.08, 0.45);
      eyeGroup.add(pupil);

      // Dual specular highlights (kunci ekspresi mata hidup!)
      const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matHighlight);
      hl1.position.set(-0.045, 0.055, 0.128);
      eyeGroup.add(hl1);

      const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), matHighlight);
      hl2.position.set(0.035, -0.042, 0.125);
      eyeGroup.add(hl2);

      // Kelopak atas tipis untuk kedipan ekspresif
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.182, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), matRed);
      lid.scale.set(0.98, 1.16, 0.72);
      lid.rotation.x = -Math.PI * 0.45; // terbuka penuh saat idle
      eyeGroup.add(lid);

      // Pipi merona halus
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), matBlush);
      blush.position.set(side * 0.12, -0.17, 0.05);
      blush.scale.set(1.25, 0.72, 1);
      eyeGroup.add(blush);

      eyeGroup.userData = { lid, iris, pupil };
      return eyeGroup;
    }

    const eyeL = createExpressiveEye(-1);
    const eyeR = createExpressiveEye(1);
    headPivot.add(eyeL);
    headPivot.add(eyeR);

    // PARUH MACAW 3D ARTIKULASI (Paruh Atas Melengkung + Paruh Bawah Bisa Membuka Saat Sorak!)
    const beakGroup = new THREE.Group();
    beakGroup.position.set(0, -0.1, 0.62);
    headPivot.add(beakGroup);

    const upperBeakGeo = new THREE.ConeGeometry(0.19, 0.44, 18);
    upperBeakGeo.rotateX(Math.PI * 0.62);
    const upperBeak = new THREE.Mesh(upperBeakGeo, matBeak);
    upperBeak.scale.set(1.05, 0.85, 1.0);
    upperBeak.position.set(0, 0.04, 0.12);
    upperBeak.castShadow = true;
    beakGroup.add(upperBeak);

    const lowerBeakPivot = new THREE.Group();
    lowerBeakPivot.position.set(0, -0.05, 0.02);
    beakGroup.add(lowerBeakPivot);

    const lowerBeakGeo = new THREE.ConeGeometry(0.14, 0.28, 14);
    lowerBeakGeo.rotateX(Math.PI * 0.46);
    const lowerBeak = new THREE.Mesh(lowerBeakGeo, matBeak);
    lowerBeak.scale.set(0.98, 0.65, 1.0);
    lowerBeak.position.set(0, -0.04, 0.1);
    lowerBeakPivot.add(lowerBeak);

    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), matBeakInside);
    tongue.scale.set(1.1, 0.45, 1.3);
    tongue.position.set(0, -0.01, 0.08);
    lowerBeakPivot.add(tongue);

    // 3. SAYAP 3D MULTI-SENDI (3 TINGKAT: BAHU MERAH -> TENGAH EMAS -> UJUNG KIPAS BIRU!)
    function createArticulated3DWing(side) {
      // side = -1 (kiri), +1 (kanan)
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.56, 0.34, -0.02);

      // Lapisan 1: Pangkal Bahu Bulu Merah (3 bulu penuh volume)
      const redGeo = createFeatherBladeGeometry(THREE, 0.62, 0.26, 0.11);
      for (let i = 0; i < 3; i++) {
        const f = new THREE.Mesh(redGeo, i === 0 ? matRed : matRedDark);
        f.scale.x = side;
        f.position.set(0, 0.05 - i * 0.11, -i * 0.03);
        f.rotation.z = side * (0.14 - i * 0.16);
        f.castShadow = true;
        shoulder.add(f);
      }

      // Sendi Tengah Sayap (Bulu Emas Marigold — menekuk dengan fase tertunda agar sangat natural!)
      const midJoint = new THREE.Group();
      midJoint.position.set(side * 0.44, -0.02, -0.02);
      shoulder.add(midJoint);

      const goldGeo = createFeatherBladeGeometry(THREE, 0.66, 0.24, 0.09);
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(goldGeo, matGold);
        f.scale.x = side;
        f.position.set(0, 0.08 - i * 0.1, -i * 0.025);
        f.rotation.z = side * (0.24 - i * 0.17);
        f.castShadow = true;
        midJoint.add(f);
      }

      // Sendi Ujung Kipas Sayap (5 Bulu Primer Biru Kobalt Panjang — melengkung aerodinamis!)
      const tipJoint = new THREE.Group();
      tipJoint.position.set(side * 0.46, 0.0, -0.02);
      midJoint.add(tipJoint);

      const blueGeo = createFeatherBladeGeometry(THREE, 0.84, 0.21, 0.075);
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(blueGeo, i % 2 === 0 ? matBlue : matBlueBright);
        f.scale.x = side;
        f.scale.y = 1 - i * 0.06;
        f.position.set(-side * 0.04, 0.12 - i * 0.095, -i * 0.02);
        f.rotation.z = side * (0.38 - i * 0.19);
        f.rotation.y = side * (-0.08 - i * 0.04);
        f.castShadow = true;
        tipJoint.add(f);
      }

      shoulder.userData = { midJoint, tipJoint, side };
      return shoulder;
    }

    const wingL = createArticulated3DWing(-1);
    const wingR = createArticulated3DWing(1);
    bodyPivot.add(wingL);
    bodyPivot.add(wingR);

    // 4. EKOR MACAW 3D BERLAPIS (Biru, Merah, Emas — Counterweight Saat Melompat!)
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.46, -0.48);
    bodyPivot.add(tailGroup);

    const tailSpecs = [
      { mat: matBlue, l: 0.96, rx: -0.58, ry: -0.26, rz: -0.18 },
      { mat: matRed, l: 1.04, rx: -0.52, ry: 0, rz: 0 },
      { mat: matGold, l: 0.88, rx: -0.62, ry: 0.26, rz: 0.18 },
    ];
    tailSpecs.forEach((ts) => {
      const tGeo = createFeatherBladeGeometry(THREE, ts.l, 0.24, 0.07);
      tGeo.rotateY(Math.PI / 2); // arahkan ke belakang (-Z)
      const tm = new THREE.Mesh(tGeo, ts.mat);
      tm.rotation.set(ts.rx, ts.ry, ts.rz);
      tm.castShadow = true;
      tailGroup.add(tm);
    });

    // 5. KAKI 3D 2-SENDI (Paha Bulu Merah -> Lutut -> Betis Kuning -> 3 Jari Cakar Atletis!)
    function createArticulated3DLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.28, -0.56, 0.02);

      // Paha bulu merah bulat
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), matRed);
      thigh.scale.set(0.95, 1.25, 0.95);
      thigh.position.set(0, -0.12, 0);
      thigh.castShadow = true;
      hip.add(thigh);

      // Sendi Lutut
      const knee = new THREE.Group();
      knee.position.set(0, -0.3, 0);
      hip.add(knee);

      // Betis kuning
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.42, 14), matGold);
      shin.position.set(0, -0.2, 0);
      shin.castShadow = true;
      knee.add(shin);

      // Sendi Pergelangan & Telapak Kaki (3 jari depan + 1 jari belakang)
      const foot = new THREE.Group();
      foot.position.set(0, -0.42, 0.04);
      knee.add(foot);

      const toeGeo = new THREE.SphereGeometry(0.085, 12, 10);
      [-0.36, 0, 0.36].forEach((ang, idx) => {
        const toe = new THREE.Mesh(toeGeo, matGold);
        toe.scale.set(0.82, 0.56, idx === 1 ? 2.2 : 1.9);
        toe.position.set(Math.sin(ang) * 0.14, 0, Math.cos(ang) * 0.16);
        toe.rotation.y = ang;
        toe.castShadow = true;
        foot.add(toe);
      });
      const backToe = new THREE.Mesh(toeGeo, matGold);
      backToe.scale.set(0.76, 0.54, 1.4);
      backToe.position.set(0, 0, -0.14);
      foot.add(backToe);

      hip.userData = { knee, foot, side };
      return hip;
    }

    const legL = createArticulated3DLeg(-1);
    const legR = createArticulated3DLeg(1);
    bodyPivot.add(legL);
    bodyPivot.add(legR);

    return {
      root,
      bodyPivot,
      headPivot,
      crestGroup,
      eyeL,
      eyeR,
      lowerBeakPivot,
      wingL,
      wingR,
      tailGroup,
      legL,
      legR,
    };
  }

  // ==================== CONTROLLER INSTANCE PER CANVAS ====================
  function mount(containerId, options = {}) {
    if (!window.THREE) return null;
    const container = document.getElementById(containerId);
    if (!container) return null;

    const THREE = window.THREE;
    const withBall = options.withBall !== false;
    const allowDragRotate = Boolean(options.allowDragRotate);

    const initW = Math.max(260, container.clientWidth || 340);
    const initH = Math.max(280, options.height || 340);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
    renderer.setSize(initW, initH);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'ricco-3d-canvas';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 60);
    const baseCamPos = new THREE.Vector3(0, 1.72, 6.25);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 1.42, 0);

    // Pencahayaan 3-Titik + Golden Backlight Rim (Khas Miraitowa Tokyo 2020!)
    const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xcab3f5, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4d9, 1.32);
    keyLight.position.set(3.5, 6.5, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -2.0;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    // Rim Light Emas-Magenta dari belakang agar siluet bulu 3D bersinar lembut!
    const rimGold = new THREE.DirectionalLight(0xffcf6b, 0.95);
    rimGold.position.set(-3.8, 4.2, -4.5);
    scene.add(rimGold);

    const rimTeal = new THREE.DirectionalLight(0x4be3d2, 0.52);
    rimTeal.position.set(3.6, 1.8, -3.5);
    scene.add(rimTeal);

    // Lantai penangkap bayangan lembut
    const shadowTex = createSoftShadowTexture(THREE);
    const mascotShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 2.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
    );
    mascotShadow.rotation.x = -Math.PI / 2;
    mascotShadow.position.set(0, 0.04, 0);
    scene.add(mascotShadow);

    // Bangun Karakter 3D Ricco
    const rig = buildRiccoCharacter(THREE);
    scene.add(rig.root);

    // Bola Sepak 3D Realistis + Bayangan Lantai + Jejak Cahaya Tendangan
    let ballMesh = null;
    let ballShadow = null;
    let kickBurstParticles = [];
    const ballRadius = 0.36;
    const ballIdlePos = new THREE.Vector3(0.84, ballRadius + 0.04, 0.42);
    const prevBallPos = ballIdlePos.clone();

    if (withBall) {
      const ballTex = createSoccerBallTexture(THREE);
      const ballGeo = new THREE.SphereGeometry(ballRadius, 32, 24);
      const ballMat = new THREE.MeshStandardMaterial({
        map: ballTex,
        roughness: 0.32,
        metalness: 0.06,
      });
      ballMesh = new THREE.Mesh(ballGeo, ballMat);
      ballMesh.position.copy(ballIdlePos);
      ballMesh.castShadow = true;
      scene.add(ballMesh);

      ballShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.95),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
      );
      ballShadow.rotation.x = -Math.PI / 2;
      ballShadow.position.set(ballIdlePos.x, 0.045, ballIdlePos.z);
      scene.add(ballShadow);

      // 18 partikel kilau & kelopak 3D mini saat bola ditendang
      const pGeo = new THREE.OctahedronGeometry(0.065, 0);
      const pColors = [0xffd166, 0xe54b86, 0x26c6da, 0x9b72f2, 0xff8a65];
      for (let i = 0; i < 18; i++) {
        const pm = new THREE.Mesh(
          pGeo,
          new THREE.MeshBasicMaterial({ color: pColors[i % pColors.length], transparent: true, opacity: 0 })
        );
        pm.visible = false;
        pm.userData = { vx: 0, vy: 0, vz: 0, life: 0 };
        scene.add(pm);
        kickBurstParticles.push(pm);
      }
    }

    // State Animasi Natural
    let mode = 'idle'; // 'idle' | 'dribble' | 'kick' | 'celebrate'
    let modeStartTime = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;
    let smoothLookX = 0;
    let smoothLookY = 0;
    let userYaw = 0;
    let targetUserYaw = 0;
    let isDragging = false;
    let lastDragX = 0;
    let nextBlinkAt = 2.4;
    let blinkProgress = 0;
    let isBlinking = false;
    let onKickCallback = null;

    // Mouse tracking natural di seluruh halaman
    const onPointerMoveGlobal = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.45;
      pointerNormX = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
      pointerNormY = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
    };
    window.addEventListener('pointermove', onPointerMoveGlobal, { passive: true });

    // Drag-to-rotate 360° khusus viewer Halaman Tentang & Maskot
    if (allowDragRotate) {
      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.addEventListener('pointerdown', (e) => {
        isDragging = true;
        lastDragX = e.clientX;
        renderer.domElement.style.cursor = 'grabbing';
      });
      window.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        targetUserYaw += dx * 0.012;
      }, { passive: true });
      window.addEventListener('pointerup', () => {
        isDragging = false;
        renderer.domElement.style.cursor = 'grab';
      });
    }

    // Resize observer responsif agar tajam di HP & Laptop
    const handleResize = () => {
      const w = Math.max(240, container.clientWidth || initW);
      const h = Math.max(260, options.height || (w < 340 ? 300 : 350));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    function spawn3DKickSparks(origin) {
      kickBurstParticles.forEach((p) => {
        p.visible = true;
        p.position.copy(origin);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 3.4;
        p.userData.vx = Math.cos(ang) * spd;
        p.userData.vy = 1.2 + Math.random() * 3.0;
        p.userData.vz = 2.4 + Math.random() * 3.6;
        p.userData.life = 1.0;
        p.material.opacity = 1;
      });
    }

    const clock = new THREE.Clock();
    let rafId = null;

    function animate() {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const elapsedMode = t - modeStartTime;

      // Smooth damped mouse tracking & drag yaw
      smoothLookX += (pointerNormX - smoothLookX) * 0.08;
      smoothLookY += (pointerNormY - smoothLookY) * 0.08;
      userYaw += (targetUserYaw - userYaw) * 0.1;

      // Natural Eye Blinking setiap 2.6 - 4.4 detik
      if (!isBlinking && t >= nextBlinkAt) {
        isBlinking = true;
        blinkProgress = 0;
        nextBlinkAt = t + 2.6 + Math.random() * 2.0;
      }
      let lidClose = 0;
      if (isBlinking) {
        blinkProgress += dt * 9.5;
        if (blinkProgress >= Math.PI) {
          isBlinking = false;
          lidClose = 0;
        } else {
          lidClose = Math.sin(blinkProgress);
        }
      }
      const lidRot = -Math.PI * 0.45 + lidClose * (Math.PI * 0.48);
      rig.eyeL.userData.lid.rotation.x = lidRot;
      rig.eyeR.userData.lid.rotation.x = lidRot;

      // Reset baseline transform sebelum fase animasi
      let bodyX = 0;
      let bodyY = 1.38;
      let bodyZ = 0;
      let bodyTiltX = 0;
      let bodyTiltZ = 0;
      let bodyYaw = userYaw + (allowDragRotate ? 0 : smoothLookX * 0.22);
      let squashY = 1;

      let wingSpeed = 2.6;
      let wingAmpZ = 0.44;
      let wingBaseZ = 0.08;
      let wingSweepY = 0.24;

      let hipLX = 0, kneeLX = 0;
      let hipRX = 0, kneeRX = 0;
      let beakOpen = 0.06;

      let camTargetX = smoothLookX * 0.32;
      let camTargetY = baseCamPos.y - smoothLookY * 0.18;
      let camTargetZ = baseCamPos.z;

      if (mode === 'idle') {
        // ---- FASE IDLE NATURAL: Napas lembut, sayap mengepak 3D atas-bawah dengan wave tip lag! ----
        bodyY = 1.38 + Math.sin(t * 2.2) * 0.06;
        squashY = 1 + Math.sin(t * 2.2) * 0.022;
        bodyTiltZ = Math.sin(t * 1.1) * 0.035;
        bodyTiltX = Math.sin(t * 1.4) * 0.025;

        // Kaki sedikit fleksibel memantul mengikuti napas
        const kneeIdle = Math.max(0, -Math.sin(t * 2.2)) * 0.14;
        hipLX = -kneeIdle * 0.5;
        kneeLX = kneeIdle;
        hipRX = -kneeIdle * 0.5;
        kneeRX = kneeIdle;

        // Bola 3D di samping kaki Ricco memantul & berputar halus
        if (ballMesh) {
          ballMesh.visible = true;
          const bBounce = Math.abs(Math.sin(t * 2.4)) * 0.1;
          ballMesh.position.set(ballIdlePos.x, ballIdlePos.y + bBounce, ballIdlePos.z);
          ballMesh.rotation.y += dt * 0.9;
          ballMesh.rotation.x += dt * 0.45;
        }
      } else if (mode === 'dribble') {
        // ---- FASE DRIBBLE NATURAL 5.0 DETIK (Koreografi Atletik Miraitowa!) ----
        const p = Math.min(1, elapsedMode / 5.0);

        if (elapsedMode < 4.55) {
          // 0.0 - 4.55s: Dribble lincah + juggle-hop dinamis kiri-kanan!
          const weaveFreq = 4.6;
          const weave = Math.sin(elapsedMode * weaveFreq);
          const hop = Math.abs(Math.sin(elapsedMode * weaveFreq));

          bodyX = weave * 0.34;
          bodyY = 1.32 + hop * 0.24;
          bodyZ = 0.12 + Math.sin(elapsedMode * 2.3) * 0.12;
          bodyTiltX = 0.16; // condong atletis fokus menggiring bola
          bodyTiltZ = -weave * 0.14;
          bodyYaw = weave * 0.3;
          squashY = 1 + (hop - 0.45) * 0.08;

          // Sayap mengepak cepat & melebar menjaga keseimbangan 3D!
          wingSpeed = 8.4;
          wingAmpZ = 0.56;
          wingBaseZ = 0.24;
          wingSweepY = 0.42;

          // Kaki kiri & kanan bergantian mengetuk bola dengan tekukan lutut realistis
          const tapL = Math.max(0, Math.sin(elapsedMode * weaveFreq));
          const tapR = Math.max(0, -Math.sin(elapsedMode * weaveFreq));
          hipLX = -0.58 * tapL;
          kneeLX = 0.72 * tapL;
          hipRX = -0.58 * tapR;
          kneeRX = 0.72 * tapR;
          beakOpen = 0.18 + hop * 0.14;

          // Bola 3D bergulir, melambung dengan gravitasi & berputar mengikuti kecepatannya!
          if (ballMesh) {
            ballMesh.visible = true;
            const bx = -weave * 0.58;
            const bounceFreq = elapsedMode > 2.0 && elapsedMode < 3.5 ? 9.2 : 6.4;
            const bounceH = elapsedMode > 2.0 && elapsedMode < 3.5 ? 0.54 : 0.28;
            const by = ballRadius + 0.04 + Math.abs(Math.sin(elapsedMode * bounceFreq)) * bounceH;
            const bz = 0.62 + Math.cos(elapsedMode * weaveFreq) * 0.22;
            prevBallPos.copy(ballMesh.position);
            ballMesh.position.set(bx, by, bz);

            // Putaran fisik bola selaras arah gerak
            const dvx = ballMesh.position.x - prevBallPos.x;
            const dvz = ballMesh.position.z - prevBallPos.z;
            ballMesh.rotation.z -= dvx * 3.8;
            ballMesh.rotation.x += dvz * 3.8 + dt * 6.5;
          }

          // Kamera sedikit zoom-in dinamis mengikuti aksi dribble
          camTargetX = bodyX * 0.35;
          camTargetY = baseCamPos.y - 0.08;
          camTargetZ = baseCamPos.z - 0.42 * Math.sin(p * Math.PI);
        } else {
          // 4.55 - 5.0s: ANTICIPATION FRAME (Ricco ancang-ancang tarik kaki kanan ke belakang!)
          const prep = Math.min(1, (elapsedMode - 4.55) / 0.45);
          bodyX = -0.14 * prep;
          bodyY = 1.26;
          bodyZ = 0.05;
          bodyTiltX = -0.14 * prep; // badan agak menarik ke belakang siap menendang keras!
          bodyTiltZ = 0.16 * prep;
          bodyYaw = -0.28 * prep;

          wingSpeed = 10.0;
          wingAmpZ = 0.25;
          wingBaseZ = 0.52; // sayap membentang gagah!
          wingSweepY = 0.35;

          // Kaki kiri menumpu kuat, kaki kanan ditarik jauh ke belakang!
          hipLX = -0.25 * prep;
          kneeLX = 0.36 * prep;
          hipRX = 0.92 * prep;
          kneeRX = 0.85 * prep;
          beakOpen = 0.26;

          if (ballMesh) {
            ballMesh.position.lerp(new THREE.Vector3(0.18, ballRadius + 0.05, 0.78), 0.24);
            ballMesh.rotation.x += dt * 4;
          }

          camTargetZ = baseCamPos.z - 0.62 * prep;
        }
      } else if (mode === 'kick') {
        // ---- FASE TENDANGAN POWER-KICK KE ARAH PENGGUNA (BOLA MELESAT +Z KE KAMERA!) ----
        const kt = Math.min(1, elapsedMode / 2.35);

        if (elapsedMode < 0.55) {
          // Ayunan kaki kanan kuat menerjang ke depan!
          const sw = Math.min(1, elapsedMode / 0.22);
          const easeOut = 1 - Math.pow(1 - sw, 3);
          bodyY = 1.46 + Math.sin(sw * Math.PI) * 0.22;
          bodyTiltX = -0.18 * easeOut;
          bodyTiltZ = -0.15 * easeOut;
          bodyYaw = 0.22 * easeOut;

          hipRX = 0.92 - easeOut * 2.15; // ayunan cepat ke depan!
          kneeRX = 0.85 * (1 - easeOut);
          hipLX = 0.18 * easeOut;
          kneeLX = 0.22;

          wingSpeed = 12;
          wingAmpZ = 0.3;
          wingBaseZ = 0.62; // sayap mengembang heroik
          beakOpen = 0.45; // bersorak GOOOAL!
        } else {
          // Pose selebrasi bahagia setelah menendang!
          const celT = elapsedMode - 0.55;
          const jump = Math.abs(Math.sin(celT * 5.2)) * 0.26 * Math.max(0, 1 - celT / 1.7);
          bodyY = 1.38 + jump;
          bodyTiltZ = Math.sin(celT * 6.5) * 0.09;
          wingSpeed = 9.5;
          wingAmpZ = 0.52;
          wingBaseZ = 0.42;
          beakOpen = 0.38 * Math.max(0, 1 - celT / 1.8);
          hipLX = -jump * 1.1;
          kneeLX = jump * 1.4;
          hipRX = -jump * 1.1;
          kneeRX = jump * 1.4;
        }

        // Bola 3D melesat cepat lurus ke lensa kamera (+Z) lalu kembali saat selesai!
        if (ballMesh) {
          if (elapsedMode < 0.72) {
            const ft = elapsedMode / 0.72;
            ballMesh.visible = true;
            ballMesh.position.set(
              0.18 * (1 - ft),
              ballRadius + 0.05 + ft * 1.35,
              0.78 + Math.pow(ft, 1.35) * 6.2
            );
            ballMesh.rotation.x -= dt * 28;
            ballMesh.rotation.y += dt * 11;
          } else {
            ballMesh.visible = false;
          }
        }

        if (kt >= 1) {
          mode = 'idle';
          modeStartTime = t;
          if (ballMesh) {
            ballMesh.position.copy(ballIdlePos);
            ballMesh.visible = true;
          }
        }
      } else if (mode === 'celebrate') {
        // Pose lompat ceria singkat (khusus klik Ricco di halaman Tentang & Maskot)
        const ct = elapsedMode;
        const jump = Math.sin(Math.min(1, ct / 1.1) * Math.PI) * 0.42;
        bodyY = 1.38 + jump;
        bodyYaw = userYaw + Math.min(1, ct / 1.1) * Math.PI * 2;
        wingSpeed = 10;
        wingAmpZ = 0.6;
        wingBaseZ = 0.38;
        beakOpen = 0.36 * Math.sin(Math.min(1, ct / 1.1) * Math.PI);
        if (ct >= 1.25) {
          mode = 'idle';
          modeStartTime = t;
        }
      }

      // Terapkan transformasi rangka 3D secara halus
      rig.bodyPivot.position.set(bodyX, bodyY, bodyZ);
      rig.bodyPivot.rotation.set(bodyTiltX, bodyYaw, bodyTiltZ);
      rig.bodyPivot.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));

      // Kepala menoleh natural mengikuti kursor (atau memandang bola saat dribble!)
      const targetHeadYaw = mode === 'dribble' ? -bodyX * 0.55 : smoothLookX * 0.38;
      const targetHeadPitch = mode === 'dribble' ? 0.24 : smoothLookY * 0.24;
      rig.headPivot.rotation.y += (targetHeadYaw - rig.headPivot.rotation.y) * 0.14;
      rig.headPivot.rotation.x += (targetHeadPitch - rig.headPivot.rotation.x) * 0.14;
      rig.headPivot.rotation.z = Math.sin(t * 1.8) * 0.04;

      // Secondary spring motion pada Jambul Kepala & Ekor!
      rig.crestGroup.rotation.x = -0.06 - (bodyY - 1.38) * 0.75 + Math.sin(t * 4.5) * 0.06;
      rig.tailGroup.rotation.x = Math.sin(t * 3.1) * 0.12 - (bodyY - 1.38) * 0.5;
      rig.tailGroup.rotation.y = Math.cos(t * 2.2) * 0.08;

      // Paruh bawah artikulasi
      rig.lowerBeakPivot.rotation.x = beakOpen;

      // SAYAP 3D MULTI-JOINTED (Gelombang Alami: Bahu -> Tengah tertunda -> Ujung tertunda!)
      [rig.wingL, rig.wingR].forEach((w) => {
        const s = w.userData.side;
        const w1 = Math.sin(t * wingSpeed);
        const w2 = Math.sin(t * wingSpeed - 0.55); // fase tertunda sendi tengah
        const w3 = Math.sin(t * wingSpeed - 1.05); // fase tertunda ujung bulu

        w.rotation.z = s * (wingBaseZ + w1 * wingAmpZ);
        w.rotation.y = s * (-0.18 + Math.cos(t * wingSpeed) * wingSweepY);
        w.rotation.x = 0.08 + w1 * 0.14;

        w.userData.midJoint.rotation.z = s * (w2 * 0.34);
        w.userData.midJoint.rotation.y = s * (-0.12 + w2 * 0.16);

        w.userData.tipJoint.rotation.z = s * (w3 * 0.42);
        w.userData.tipJoint.rotation.x = w3 * 0.18;
      });

      // Kaki 2-sendi
      rig.legL.rotation.x = hipLX;
      rig.legL.userData.knee.rotation.x = kneeLX;
      rig.legR.rotation.x = hipRX;
      rig.legR.userData.knee.rotation.x = kneeRX;

      // Bayangan lantai dinamis mengikuti posisi & ketinggian Ricco serta Bola
      const liftRatio = Math.max(0.5, 1 - (bodyY - 1.38) * 0.55);
      mascotShadow.position.x = bodyX;
      mascotShadow.position.z = bodyZ;
      mascotShadow.scale.setScalar(liftRatio);

      if (ballMesh && ballShadow) {
        ballShadow.visible = ballMesh.visible;
        ballShadow.position.x = ballMesh.position.x;
        ballShadow.position.z = ballMesh.position.z;
        const bLift = Math.max(0.32, 1 - (ballMesh.position.y - ballRadius) * 0.65);
        ballShadow.scale.setScalar(bLift);
        ballShadow.material.opacity = 0.65 * bLift;
      }

      // Update partikel kilau 3D saat tendangan
      for (let i = 0; i < kickBurstParticles.length; i++) {
        const p = kickBurstParticles[i];
        if (!p.visible) continue;
        p.userData.life -= dt * 1.15;
        if (p.userData.life <= 0) {
          p.visible = false;
        } else {
          p.position.x += p.userData.vx * dt;
          p.position.y += p.userData.vy * dt;
          p.position.z += p.userData.vz * dt;
          p.userData.vy -= 4.8 * dt;
          p.rotation.x += dt * 7;
          p.rotation.y += dt * 6;
          p.material.opacity = p.userData.life;
        }
      }

      // Gerak kamera 3D halus & sinematik
      camera.position.x += (camTargetX - camera.position.x) * 0.08;
      camera.position.y += (camTargetY - camera.position.y) * 0.08;
      camera.position.z += (camTargetZ - camera.position.z) * 0.08;
      camera.lookAt(bodyX * 0.25, 1.38, 0);

      renderer.render(scene, camera);
    }

    animate();

    return {
      startDribble() {
        mode = 'dribble';
        modeStartTime = clock.elapsedTime;
      },
      triggerKick(cb) {
        mode = 'kick';
        modeStartTime = clock.elapsedTime;
        onKickCallback = cb || null;
        if (ballMesh) spawn3DKickSparks(ballMesh.position);
        if (onKickCallback) onKickCallback();
      },
      celebrateJump() {
        if (mode !== 'idle') return;
        mode = 'celebrate';
        modeStartTime = clock.elapsedTime;
      },
      resetIdle() {
        mode = 'idle';
        modeStartTime = clock.elapsedTime;
        if (ballMesh) {
          ballMesh.position.copy(ballIdlePos);
          ballMesh.visible = true;
        }
      },
      getBallScreenRect() {
        if (!ballMesh) return renderer.domElement.getBoundingClientRect();
        const v = ballMesh.position.clone().project(camera);
        const rect = renderer.domElement.getBoundingClientRect();
        const x = rect.left + (v.x * 0.5 + 0.5) * rect.width;
        const y = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
        return { left: x - 40, top: y - 40, width: 80, height: 80 };
      },
      resize: handleResize,
    };
  }

  return { mount };
})();
