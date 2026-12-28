/* ============================================================================
 * MESIN RODA UNDIAN LINGKARAN 6 TIM (TECHNICAL MEETING SPINNING WHEEL)
 * Canvas High-DPI dengan 6 segmen warna Olimpiade, lampu panggung berkedip,
 * jarum penunjuk berdetak sinkron dengan Web Audio API, dan efek Confetti.
 * ============================================================================ */

window.OLIMPIADE_WHEEL = (function () {
  const SEGMENT_COLORS = [
    { bg: '#5B37B7', text: '#FFFDF8' }, // Carnival Royal Violet
    { bg: '#E54B86', text: '#FFFFFF' }, // Lotus Rose-Magenta
    { bg: '#1DB8A8', text: '#FFFFFF' }, // Ricco Tropical Teal
    { bg: '#F59E0B', text: '#26144D' }, // Sunset Marigold Gold
    { bg: '#7E57C2', text: '#FFFDF8' }, // Amethyst Lavender
    { bg: '#EF6C57', text: '#FFFFFF' }, // Warm Coral Tangerine
  ];

  class DrawingWheel {
    constructor(canvas, pointerEl) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.pointerEl = pointerEl;
      this.items = []; // Array of { name, colorIndex }
      this.angle = -Math.PI / 2; // mulai rapi dari atas
      this.isSpinning = false;
      this.bulbPhase = 0;
      this.rafId = null;
      this.lastTickIndex = -1;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.startIdleLightLoop();
    }

    resize() {
      if (!this.canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displaySize = this.canvas.parentElement
        ? Math.min(this.canvas.parentElement.clientWidth, 430)
        : 400;
      const size = Math.max(260, displaySize);
      this.size = size;
      this.canvas.width = size * dpr;
      this.canvas.height = size * dpr;
      this.canvas.style.width = size + 'px';
      this.canvas.style.height = size + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    setItems(teamList) {
      this.items = teamList.map((entry, idx) =>
        typeof entry === 'string'
          ? { name: entry, colorIndex: idx % SEGMENT_COLORS.length }
          : entry
      );
      this.draw();
    }

    startIdleLightLoop() {
      setInterval(() => {
        if (!this.isSpinning && !document.hidden && this.canvas && this.canvas.offsetParent !== null) {
          this.bulbPhase = (this.bulbPhase + 1) % 2;
          this.draw();
        }
      }, 800);
    }

    draw() {
      const ctx = this.ctx;
      const size = this.size || 380;
      const cx = size / 2;
      const cy = size / 2;
      const outerRadius = size / 2 - 8;
      const wheelRadius = outerRadius - 18;

      ctx.clearRect(0, 0, size, size);

      // Bayangan lingkaran luar
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#2A1E57';
      ctx.shadowColor = 'rgba(35, 25, 74, 0.35)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fill();
      ctx.restore();

      // Bingkai ganda lavender-peach
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius - 2, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFB87A';
      ctx.stroke();

      // 18 Lampu LED panggung di sekeliling bingkai luar
      const bulbCount = 18;
      for (let b = 0; b < bulbCount; b++) {
        const ba = (b / bulbCount) * Math.PI * 2;
        const bx = cx + Math.cos(ba) * (outerRadius - 9);
        const by = cy + Math.sin(ba) * (outerRadius - 9);
        const isLit = (b + this.bulbPhase) % 2 === 0;

        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = isLit ? '#A5EBE0' : '#6A54B5';
        if (isLit) {
          ctx.shadowColor = '#A5EBE0';
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      const count = this.items.length;

      // Jika seluruh 6 tim sudah selesai diundi
      if (count === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, wheelRadius);
        grad.addColorStop(0, '#F5F2FF');
        grad.addColorStop(1, '#B8E9FD');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.fillStyle = '#23194A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 22px "Playfair Display", Georgia, serif';
        ctx.fillText('6 / 6 TIM SELESAI', cx, cy - 16);
        ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#49368E';
        ctx.fillText('Semua slot bagan telah terisi!', cx, cy + 16);
        return;
      }

      const sliceAngle = (Math.PI * 2) / count;

      // Gambar setiap segmen tim
      for (let i = 0; i < count; i++) {
        const item = this.items[i];
        const palette = SEGMENT_COLORS[item.colorIndex % SEGMENT_COLORS.length];
        const startA = this.angle + i * sliceAngle;
        const endA = startA + sliceAngle;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, wheelRadius, startA, endA);
        ctx.closePath();
        ctx.fillStyle = palette.bg;
        ctx.fill();

        // Garis pembatas krem elegan
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FAF4E6';
        ctx.stroke();

        // Label nama tim radial (otomatis wrap 2 baris & fit agar tidak pernah terpotong!)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startA + sliceAngle / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = palette.text;

        const innerSafe = 44;
        const outerSafe = wheelRadius - 14;
        const maxWidth = Math.max(60, outerSafe - innerSafe);
        const midX = (innerSafe + outerSafe) / 2;
        const rawName = String(item.name || '').trim();

        let fontSize = size < 320 ? 11.5 : count <= 4 ? 14 : 12.5;
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = 2;

        // Cek apakah muat 1 baris; jika panjang & ada spasi (mis. "Ilmu Lingkungan"), pecah 2 baris rapi
        if (ctx.measureText(rawName).width <= maxWidth) {
          ctx.fillText(rawName, midX, 0);
        } else if (rawName.includes(' ')) {
          const words = rawName.split(/\s+/);
          let line1 = words[0];
          let line2 = words.slice(1).join(' ');
          // Seimbangkan 2 baris jika lebih dari 2 kata
          if (words.length > 2) {
            const half = Math.ceil(words.length / 2);
            line1 = words.slice(0, half).join(' ');
            line2 = words.slice(half).join(' ');
          }
          fontSize = Math.max(9.5, fontSize - 1);
          ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
          while (fontSize > 9 && (ctx.measureText(line1).width > maxWidth || ctx.measureText(line2).width > maxWidth)) {
            fontSize -= 0.5;
            ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
          }
          const lh = fontSize * 1.18;
          ctx.fillText(line1, midX, -lh / 2, maxWidth);
          ctx.fillText(line2, midX, lh / 2, maxWidth);
        } else {
          while (fontSize > 9 && ctx.measureText(rawName).width > maxWidth) {
            fontSize -= 0.5;
            ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
          }
          ctx.fillText(rawName, midX, 0, maxWidth);
        }
        ctx.restore();
      }

      // Pin/Peg kuningan di batas tiap segmen
      for (let i = 0; i < count; i++) {
        const pegA = this.angle + i * sliceAngle;
        const px = cx + Math.cos(pegA) * (wheelRadius - 4);
        const py = cy + Math.sin(pegA) * (wheelRadius - 4);
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF4C2';
        ctx.strokeStyle = '#12372A';
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
      }

      // Hub Medali Pusat Roda
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#FBF9FF';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FFB87A';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#332569';
      ctx.fill();

      ctx.fillStyle = '#FFE1A8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(this.isSpinning ? 'UNDI...' : 'PUTAR', cx, cy + 0.5);
    }

    getWinningIndex(currentAngle) {
      const n = this.items.length;
      if (n === 0) return -1;
      const slice = (Math.PI * 2) / n;
      // Jarum berada tepat di posisi atas (-Math.PI / 2 === 1.5 * Math.PI)
      const pointerAngle = 1.5 * Math.PI;
      const rel = (((pointerAngle - currentAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return Math.floor(rel / slice) % n;
    }

    spin(onComplete, durationSeconds) {
      if (this.isSpinning || this.items.length === 0) return;

      this.isSpinning = true;
      const startAngle = this.angle;
      const customMs = Math.max(1500, Math.min(12000, Number(durationSeconds || 5) * 1000));
      const extraRotations = (this.items.length === 1 ? 3 : Math.max(4, Math.round(customMs / 700))) * Math.PI * 2;
      const randomOffset = Math.random() * Math.PI * 2;
      const totalDelta = extraRotations + randomOffset;
      const duration = this.items.length === 1 ? Math.min(customMs, 2200) : customMs;
      const startTime = performance.now();
      this.lastTickIndex = this.getWinningIndex(this.angle);

      const animate = (now) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        // Quartic ease-out untuk efek pelambatan dramatis ala panggung TV
        const eased = 1 - Math.pow(1 - t, 4);
        this.angle = startAngle + totalDelta * eased;

        // Kedipkan lampu lebih cepat selama berputar
        if (Math.floor(elapsed / 95) % 2 !== this.bulbPhase) {
          this.bulbPhase = (this.bulbPhase + 1) % 2;
        }

        // Deteksi perpindahan segmen di bawah jarum untuk efek suara & goyang jarum
        const currentIdx = this.getWinningIndex(this.angle);
        if (currentIdx !== this.lastTickIndex) {
          this.lastTickIndex = currentIdx;
          if (window.OLIMPIADE_SOUND) {
            window.OLIMPIADE_SOUND.playTick(0.9 + (1 - t) * 0.35);
          }
          if (this.pointerEl) {
            this.pointerEl.classList.remove('pointer-kick');
            void this.pointerEl.offsetWidth;
            this.pointerEl.classList.add('pointer-kick');
          }
        }

        this.draw();

        if (t < 1) {
          this.rafId = requestAnimationFrame(animate);
        } else {
          this.isSpinning = false;
          this.angle = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          this.draw();
          const winIdx = this.getWinningIndex(this.angle);
          const winner = this.items[winIdx];
          if (typeof onComplete === 'function') {
            onComplete(winner, winIdx);
          }
        }
      };

      this.rafId = requestAnimationFrame(animate);
    }
  }

  // Mesin Confetti Ringan di Canvas Layar Penuh
  function launchConfetti(isBig = false) {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-overlay';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const colors = ['#E8A838', '#FF7B93', '#1E6B4B', '#FAF4E6', '#C03B3B', '#FFE082'];
    const count = isBig ? 130 : 75;
    const pieces = Array.from({ length: count }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.25 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      w: 7 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    }));

    const start = performance.now();
    function frame(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.vx *= 0.99;
        p.rot += p.vrot;
        if (now - start > 1400) p.life -= 0.025;
        if (p.life > 0 && p.y < canvas.height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive && now - start < 3200) {
        requestAnimationFrame(frame);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(frame);
  }

  return {
    DrawingWheel,
    launchConfetti,
    SEGMENT_COLORS,
  };
})();
