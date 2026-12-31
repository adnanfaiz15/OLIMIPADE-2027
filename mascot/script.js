/* ==========================================================================
   OLIMIPADE 2027 — INTERACTIVE 60FPS GSAP 3 MASCOT CONTROLLER (RICCO)
   - Nested DOM skeletal rig with spring secondary motion (jambul, tail, wings)
   - State 1: IDLE (breathing 2.6s, random blink 2.5-4s, async head/jambul, sway)
   - State 2: SINGLE CLICK (anticipation, fast-flap flight, 360° backflip, hover, land)
   - State 3: DOUBLE CLICK (jump, exact 5s thigh/knee dribble, wind-up, 1x->12x kick + shake/flash)
   - 250ms single/double click debounce + strict state lock
   ========================================================================== */

(function (global) {
  'use strict';

  const CLICK_DEBOUNCE_MS = 250;

  function registerGsapPlugins() {
    if (!global.gsap) return { hasCustomEase: false, hasPhysics2D: false };
    let hasCustomEase = false;
    let hasPhysics2D = false;

    if (global.CustomEase) {
      try {
        global.gsap.registerPlugin(global.CustomEase);
        global.CustomEase.create('riccoBounce', 'M0,0 C0.18,0.88 0.34,1.06 0.56,1 0.76,0.96 0.88,1 1,1');
        global.CustomEase.create('riccoSnap', 'M0,0 C0.16,0.94 0.32,1.08 0.52,1 0.74,0.98 0.86,1 1,1');
        global.CustomEase.create('riccoGlide', 'M0,0 C0.22,0.62 0.36,1 1,1');
        hasCustomEase = true;
      } catch (e) {
        hasCustomEase = false;
      }
    }

    if (global.Physics2DPlugin) {
      try {
        global.gsap.registerPlugin(global.Physics2DPlugin);
        hasPhysics2D = true;
      } catch (e) {
        hasPhysics2D = false;
      }
    }

    return { hasCustomEase, hasPhysics2D };
  }

  function ensureGlobalOverlays() {
    let flashEl = document.getElementById('mascot-impact-flash');
    if (!flashEl) {
      flashEl = document.createElement('div');
      flashEl.id = 'mascot-impact-flash';
      flashEl.className = 'mascot-impact-flash';
      flashEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(flashEl);
    }

    let particleEl = document.getElementById('mascot-impact-particles');
    if (!particleEl) {
      particleEl = document.createElement('div');
      particleEl.id = 'mascot-impact-particles';
      particleEl.className = 'mascot-impact-particles';
      particleEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(particleEl);
    }

    return { flashEl, particleEl };
  }

  function buildMascotMarkup(assetBase, useCanonicalIds) {
    const base = (assetBase || 'assets/mascot').replace(/\/+$/, '');
    const idAttr = (id) => (useCanonicalIds ? ` id="${id}"` : '');
    return `
      <div class="mascot-stage-shell">
        <div${idAttr('mascot-container')} class="mascot-container" data-state="idle" role="button" tabindex="0" aria-label="Maskot OLIMIPADE Ricco. Klik 1 kali untuk terbang dan salto 360 derajat, klik 2 kali untuk dribble 5 detik dan tendang ke layar.">
          <div${idAttr('shadow')} class="mascot-shadow" aria-hidden="true"></div>
          <div${idAttr('mascot-body')} class="mascot-body">
            <div${idAttr('tail')} class="mascot-part mascot-tail">
              <img src="${base}/tail.png" alt="" draggable="false" />
            </div>
            <div${idAttr('wing-left')} class="mascot-part mascot-wing-left">
              <img src="${base}/wing-left.png" alt="" draggable="false" />
            </div>
            <div${idAttr('wing-right')} class="mascot-part mascot-wing-right">
              <img src="${base}/wing-right.png" alt="" draggable="false" />
            </div>
            <div${idAttr('leg-left')} class="mascot-part mascot-leg-left">
              <img class="part-img leg-img" src="${base}/leg-left.png" alt="" draggable="false" />
              <div${idAttr('shin-left')} class="mascot-part mascot-shin-left">
                <img src="${base}/shin-left.png" alt="" draggable="false" />
              </div>
            </div>
            <div${idAttr('leg-right')} class="mascot-part mascot-leg-right">
              <img class="part-img leg-img" src="${base}/leg-right.png" alt="" draggable="false" />
              <div${idAttr('shin-right')} class="mascot-part mascot-shin-right">
                <img src="${base}/shin-right.png" alt="" draggable="false" />
              </div>
            </div>
            <div${idAttr('torso')} class="mascot-part mascot-torso">
              <img class="part-img torso-img" src="${base}/torso.png" alt="Jersey OLIMIPADE" draggable="false" />
              <div${idAttr('head-container')} class="mascot-part mascot-head-container">
                <img${idAttr('jambul')} class="mascot-part mascot-jambul" src="${base}/jambul.png" alt="" draggable="false" />
                <img${idAttr('head-open')} class="mascot-head-face" src="${base}/head-open.png" alt="Maskot OLIMIPADE Ricco" draggable="false" />
                <img${idAttr('head-blink')} class="mascot-head-face" src="${base}/head-blink.png" alt="" draggable="false" />
              </div>
            </div>
          </div>
          <div${idAttr('soccer-ball')} class="mascot-soccer-ball" aria-hidden="true">
            <img src="${base}/soccer-ball.png" alt="Bola OLIMIPADE" draggable="false" />
          </div>
        </div>
      </div>
    `;
  }

  function createController(containerEl, options) {
    const gsap = global.gsap;
    if (!gsap || !containerEl) return null;

    const opts = Object.assign({
      interactive: true,
      enableScreenShake: true,
      onStateChange: null,
      onSound: null,
      onDribbleTick: null,
      onImpact: null,
    }, options || {});

    const plugins = registerGsapPlugins();
    const { flashEl, particleEl } = ensureGlobalOverlays();
    const bounceEase = plugins.hasCustomEase ? 'riccoBounce' : 'power2.out';
    const snapEase = plugins.hasCustomEase ? 'riccoSnap' : 'back.out(1.6)';
    const glideEase = plugins.hasCustomEase ? 'riccoGlide' : 'power2.inOut';

    // Scoped DOM queries so both canonical IDs and multiple embedded instances work flawlessly
    const el = {
      container: containerEl,
      shadow: containerEl.querySelector('.mascot-shadow'),
      body: containerEl.querySelector('.mascot-body'),
      tail: containerEl.querySelector('.mascot-tail'),
      wingLeft: containerEl.querySelector('.mascot-wing-left'),
      wingRight: containerEl.querySelector('.mascot-wing-right'),
      legLeft: containerEl.querySelector('.mascot-leg-left'),
      shinLeft: containerEl.querySelector('.mascot-shin-left'),
      legRight: containerEl.querySelector('.mascot-leg-right'),
      shinRight: containerEl.querySelector('.mascot-shin-right'),
      torso: containerEl.querySelector('.mascot-torso'),
      head: containerEl.querySelector('.mascot-head-container'),
      headOpen: containerEl.querySelectorAll('.mascot-head-face')[0],
      headBlink: containerEl.querySelectorAll('.mascot-head-face')[1],
      jambul: containerEl.querySelector('.mascot-jambul'),
      ball: containerEl.querySelector('.mascot-soccer-ball'),
    };

    const allParts = [
      el.shadow, el.body, el.tail, el.wingLeft, el.wingRight,
      el.legLeft, el.shinLeft, el.legRight, el.shinRight,
      el.torso, el.head, el.jambul, el.ball,
    ].filter(Boolean);

    let currentState = 'idle';
    let isAnimating = false;
    let idleTweens = [];
    let activeTimeline = null;
    let blinkTimer = null;
    let headTimer = null;
    let clickTimer = null;
    let clickCount = 0;

    function notifyState(stateName, detail) {
      currentState = stateName;
      el.container.setAttribute('data-state', stateName);
      el.container.classList.toggle('is-animating', isAnimating);
      if (typeof opts.onStateChange === 'function') {
        opts.onStateChange(stateName, detail || {});
      }
    }

    function notifySound(name, payload) {
      if (typeof opts.onSound === 'function') {
        opts.onSound(name, payload);
      }
    }

    function setEyesBlink(closed) {
      if (!el.headOpen || !el.headBlink) return;
      gsap.set(el.headOpen, { opacity: closed ? 0 : 1 });
      gsap.set(el.headBlink, { opacity: closed ? 1 : 0 });
    }

    function stopTimers() {
      if (blinkTimer) {
        blinkTimer.kill();
        blinkTimer = null;
      }
      if (headTimer) {
        headTimer.kill();
        headTimer = null;
      }
    }

    function killAllMotion() {
      stopTimers();
      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }
      idleTweens.forEach((tw) => { if (tw && tw.kill) tw.kill(); });
      idleTweens = [];
      gsap.killTweensOf(allParts);
      gsap.killTweensOf(el.headOpen);
      gsap.killTweensOf(el.headBlink);
    }

    // Secondary motion helper: elastic jambul follow-through on any head impulse
    function springJambul(leadAngle, settleAngle, delay) {
      if (!el.jambul) return;
      gsap.killTweensOf(el.jambul);
      const tl = gsap.timeline({ delay: delay || 0 });
      tl.to(el.jambul, {
        rotation: leadAngle,
        scaleY: 0.94,
        scaleX: 1.05,
        duration: 0.14,
        ease: 'power2.out',
        force3D: true,
      }).to(el.jambul, {
        rotation: settleAngle || 0,
        scaleY: 1,
        scaleX: 1,
        duration: 0.85,
        ease: 'elastic.out(1.2, 0.4)',
        force3D: true,
      });
      idleTweens.push(tl);
    }

    // Random natural eye blink loop (2.5 - 4.0s interval, 0.12s closed)
    function scheduleNextBlink() {
      if (blinkTimer) blinkTimer.kill();
      const waitSec = 2.5 + Math.random() * 1.5;
      blinkTimer = gsap.delayedCall(waitSec, () => {
        if (currentState !== 'idle') return;
        setEyesBlink(true);
        gsap.delayedCall(0.12, () => {
          if (currentState !== 'idle') return;
          setEyesBlink(false);
          // Occasional lively double-blink (20% chance)
          if (Math.random() < 0.2) {
            gsap.delayedCall(0.14, () => {
              if (currentState !== 'idle') return;
              setEyesBlink(true);
              gsap.delayedCall(0.1, () => {
                if (currentState === 'idle') setEyesBlink(false);
                scheduleNextBlink();
              });
            });
          } else {
            scheduleNextBlink();
          }
        });
      });
    }

    // Async gentle head tilt (±8°) + elastic spring jambul lag
    function scheduleNextHeadTilt() {
      if (headTimer) headTimer.kill();
      const waitSec = 2.1 + Math.random() * 1.6;
      headTimer = gsap.delayedCall(waitSec, () => {
        if (currentState !== 'idle') return;
        const targetDeg = (Math.random() * 16 - 8);
        const targetY = (Math.random() * 2.6 - 1.3);
        const headTw = gsap.to(el.head, {
          rotation: targetDeg,
          y: targetY,
          duration: 0.95,
          ease: 'sine.inOut',
          force3D: true,
        });
        idleTweens.push(headTw);
        // Jambul lags opposite to head acceleration, then rebounds with elastic spring!
        springJambul(-targetDeg * 1.15, targetDeg * 0.45, 0.08);
        scheduleNextHeadTilt();
      });
    }

    // =========================================================================
    // STATE 1: IDLE (Smooth 2.6s Breathing, Random Blink, Async Head/Jambul, Sway)
    // =========================================================================
    function startIdle(immediate) {
      killAllMotion();
      isAnimating = false;
      notifyState('idle', { label: 'Siap beraksi' });
      setEyesBlink(false);

      const dur = immediate ? 0 : 0.34;
      const resetTl = gsap.timeline({
        onComplete: launchIdleLoops,
      });

      resetTl.to(el.body, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.shadow, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.torso, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.head, { x: 0, y: 0, rotation: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.jambul, { rotation: 0, scaleX: 1, scaleY: 1, duration: dur, ease: 'elastic.out(1.2, 0.4)', force3D: true }, 0)
        .to(el.wingLeft, { rotation: 0, scaleX: 1, scaleY: 1, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.wingRight, { rotation: 0, scaleX: 1, scaleY: 1, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.tail, { rotation: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.legLeft, { rotation: 0, y: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.shinLeft, { rotation: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.legRight, { rotation: 0, y: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.shinRight, { rotation: 0, duration: dur, ease: 'power2.out', force3D: true }, 0)
        .to(el.ball, { opacity: 0, x: 0, y: 0, scale: 0.7, rotation: 0, filter: 'blur(0px)', duration: Math.min(dur, 0.2), force3D: true }, 0);

      activeTimeline = resetTl;
    }

    function launchIdleLoops() {
      if (currentState !== 'idle') return;
      activeTimeline = null;

      // 1. Breathing cycle (2.6s full period = 1.3s yoyo)
      idleTweens.push(gsap.to(el.torso, {
        scaleY: 1.022,
        scaleX: 0.988,
        y: -2.6,
        duration: 1.3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        force3D: true,
      }));

      // Subtle crest breathing resonance (lag 0.16s)
      idleTweens.push(gsap.to(el.jambul, {
        scaleY: 1.03,
        duration: 1.3,
        delay: 0.16,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        force3D: true,
      }));

      // 2. Relaxed opposing wing flutter (±5° with subtle elastic feather stretch)
      idleTweens.push(gsap.fromTo(el.wingLeft,
        { rotation: -5, scaleY: 0.99 },
        { rotation: 5.5, scaleY: 1.025, duration: 1.15, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
      ));
      idleTweens.push(gsap.fromTo(el.wingRight,
        { rotation: 5, scaleY: 0.99 },
        { rotation: -5.5, scaleY: 1.025, duration: 1.15, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
      ));

      // 3. Tail sway (±6°, 0.15s lag behind torso breath!)
      idleTweens.push(gsap.fromTo(el.tail,
        { rotation: -6 },
        { rotation: 6, duration: 1.3, delay: 0.15, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
      ));

      // 4. Subtle stance weight shift (±2px left-right) + matching shadow shift
      idleTweens.push(gsap.fromTo(el.body,
        { x: -2 },
        { x: 2, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
      ));
      idleTweens.push(gsap.fromTo(el.shadow,
        { x: -2, scaleX: 0.985 },
        { x: 2, scaleX: 1.015, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
      ));

      // 5. Async blink + async head tilt with elastic jambul
      scheduleNextBlink();
      scheduleNextHeadTilt();
    }

    // =========================================================================
    // STATE 2: SINGLE CLICK — TERBANG & SALTO 360°
    // =========================================================================
    function playFlySalto() {
      if (isAnimating) return;
      killAllMotion();
      isAnimating = true;
      notifyState('fly', { label: 'Terbang & Salto 360°' });
      setEyesBlink(false);

      const tl = gsap.timeline({
        defaults: { force3D: true },
        onComplete: () => {
          isAnimating = false;
          startIdle(false);
        },
      });
      activeTimeline = tl;

      // Ensure soccer ball stays hidden
      tl.set(el.ball, { opacity: 0, filter: 'blur(0px)' }, 0);

      // ----- 2A. ANTISIPASI (0.00s - 0.22s): Crouch squash, head dips, wings lower -----
      tl.to(el.torso, { y: 12, scaleY: 0.87, scaleX: 1.11, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.head, { rotation: 11, y: 5, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.jambul, { rotation: 18, scaleY: 0.93, duration: 0.2, ease: 'power2.out' }, 0.04)
        .to(el.wingLeft, { rotation: -26, scaleY: 0.94, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.wingRight, { rotation: 26, scaleY: 0.94, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.legLeft, { rotation: -16, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.shinLeft, { rotation: 22, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.legRight, { rotation: -14, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.shinRight, { rotation: 20, duration: 0.2, ease: 'power2.inOut' }, 0)
        .to(el.tail, { rotation: 14, duration: 0.2, ease: 'power2.out' }, 0.08)
        .to(el.shadow, { scaleX: 1.12, scaleY: 1.08, opacity: 1, duration: 0.2 }, 0);

      // ----- 2B. TERBANG NAIK (0.22s - 0.90s): High-freq flaps, soar up, legs tuck back -----
      tl.add(() => notifySound('takeoff'), 0.22);

      tl.to(el.torso, { y: 0, scaleY: 1.09, scaleX: 0.93, duration: 0.24, ease: 'power2.out' }, 0.22)
        .to(el.torso, { scaleY: 1.0, scaleX: 1.0, duration: 0.35, ease: 'sine.inOut' }, 0.46)
        .to(el.body, { y: -158, x: -6, duration: 0.68, ease: 'power2.out' }, 0.22)
        .to(el.shadow, { scaleX: 0.36, scaleY: 0.36, opacity: 0.2, duration: 0.66, ease: 'power2.out' }, 0.22)
        .to(el.head, { rotation: -9, y: -3, duration: 0.34, ease: 'power2.out' }, 0.24)
        // Airflow bends jambul downward/back while ascending!
        .to(el.jambul, { rotation: -26, scaleY: 0.92, duration: 0.32, ease: 'power2.out' }, 0.28)
        // Tuck legs back aerodynamically
        .to(el.legLeft, { rotation: 26, duration: 0.35, ease: 'power2.out' }, 0.24)
        .to(el.shinLeft, { rotation: 40, duration: 0.35, ease: 'power2.out' }, 0.24)
        .to(el.legRight, { rotation: 24, duration: 0.35, ease: 'power2.out' }, 0.24)
        .to(el.shinRight, { rotation: 38, duration: 0.35, ease: 'power2.out' }, 0.24)
        // Tail trails with 0.15s lag
        .to(el.tail, { rotation: -24, duration: 0.38, ease: 'power2.out' }, 0.37);

      // 4 rapid high-frequency wing flaps during ascent
      const flapTimes = [0.22, 0.38, 0.54, 0.70];
      flapTimes.forEach((t, idx) => {
        const up = idx % 2 === 0;
        tl.to(el.wingLeft, {
          rotation: up ? 30 : -28,
          scaleX: up ? 1.04 : 0.96,
          scaleY: up ? 1.06 : 0.93,
          duration: 0.15,
          ease: 'sine.inOut',
        }, t);
        tl.to(el.wingRight, {
          rotation: up ? -30 : 28,
          scaleX: up ? 1.04 : 0.96,
          scaleY: up ? 1.06 : 0.93,
          duration: 0.15,
          ease: 'sine.inOut',
        }, t);
      });

      // ----- 2C. ACROBATIC SALTO 360° (0.90s - 1.56s): Full -360° backflip at apex! -----
      tl.add(() => {
        notifySound('salto');
        setEyesBlink(true); // joyful squinted expression during peak flip
      }, 0.94);

      tl.to(el.body, { y: -178, x: 6, duration: 0.33, ease: 'sine.out' }, 0.90)
        .to(el.body, { y: -154, x: 0, duration: 0.33, ease: 'sine.in' }, 1.23)
        .to(el.body, { rotation: -360, duration: 0.66, ease: 'power1.inOut' }, 0.90)
        // Tuck wings tightly in mid-salto for acrobatic spin, then flare open!
        .to(el.wingLeft, { rotation: -40, scaleX: 0.88, scaleY: 0.9, duration: 0.24, ease: 'power2.in' }, 0.90)
        .to(el.wingRight, { rotation: 40, scaleX: 0.88, scaleY: 0.9, duration: 0.24, ease: 'power2.in' }, 0.90)
        .to(el.wingLeft, { rotation: 28, scaleX: 1.06, scaleY: 1.06, duration: 0.26, ease: snapEase }, 1.32)
        .to(el.wingRight, { rotation: -28, scaleX: 1.06, scaleY: 1.06, duration: 0.26, ease: snapEase }, 1.32)
        // Dramatic crest & tail air-trail during spin
        .to(el.jambul, { rotation: 34, scaleY: 1.08, duration: 0.3, ease: 'power2.inOut' }, 0.94)
        .to(el.jambul, { rotation: -18, scaleY: 0.96, duration: 0.28, ease: 'power2.out' }, 1.26)
        .to(el.tail, { rotation: 28, duration: 0.32, ease: 'power2.inOut' }, 1.05)
        .to(el.tail, { rotation: -16, duration: 0.3, ease: 'power2.out' }, 1.37)
        .to(el.head, { rotation: 8, duration: 0.3, ease: 'sine.inOut' }, 0.96)
        .to(el.head, { rotation: 0, duration: 0.28, ease: 'sine.out' }, 1.28);

      tl.add(() => setEyesBlink(false), 1.48);

      // Normalize -360 rotation back to 0 cleanly at end of backflip
      tl.set(el.body, { rotation: 0 }, 1.56);

      // ----- 2D. HOVER (1.56s - 2.06s, exact 0.50s gentle mid-air hover) -----
      tl.to(el.body, { y: -164, duration: 0.25, ease: 'sine.inOut' }, 1.56)
        .to(el.body, { y: -148, duration: 0.25, ease: 'sine.inOut' }, 1.81)
        .to(el.wingLeft, { rotation: -14, scaleX: 1, scaleY: 1, duration: 0.24, ease: 'sine.inOut' }, 1.58)
        .to(el.wingLeft, { rotation: 20, duration: 0.24, ease: 'sine.inOut' }, 1.82)
        .to(el.wingRight, { rotation: 14, scaleX: 1, scaleY: 1, duration: 0.24, ease: 'sine.inOut' }, 1.58)
        .to(el.wingRight, { rotation: -20, duration: 0.24, ease: 'sine.inOut' }, 1.82)
        .to(el.jambul, { rotation: 6, duration: 0.48, ease: 'elastic.out(1.2, 0.4)' }, 1.58)
        .to(el.tail, { rotation: 10, duration: 0.45, ease: 'sine.inOut' }, 1.66)
        .to(el.legLeft, { rotation: 10, duration: 0.42, ease: 'sine.out' }, 1.62)
        .to(el.shinLeft, { rotation: 14, duration: 0.42, ease: 'sine.out' }, 1.62)
        .to(el.legRight, { rotation: 8, duration: 0.42, ease: 'sine.out' }, 1.62)
        .to(el.shinRight, { rotation: 12, duration: 0.42, ease: 'sine.out' }, 1.62);

      // ----- 2E. GLIDE DOWN & LANDING CUSHION + DOUBLE JAMBUL BOUNCE (2.06s - 3.10s) -----
      tl.to(el.body, { y: 0, x: 0, duration: 0.46, ease: 'power2.in' }, 2.06)
        .to(el.shadow, { scaleX: 1.14, scaleY: 1.1, opacity: 1, duration: 0.46, ease: 'power2.in' }, 2.06)
        .to(el.wingLeft, { rotation: 24, duration: 0.44, ease: glideEase }, 2.06)
        .to(el.wingRight, { rotation: -24, duration: 0.44, ease: glideEase }, 2.06)
        .to(el.jambul, { rotation: -18, duration: 0.42, ease: 'power1.in' }, 2.08)
        .to(el.legLeft, { rotation: -4, duration: 0.42 }, 2.08)
        .to(el.shinLeft, { rotation: 6, duration: 0.42 }, 2.08)
        .to(el.legRight, { rotation: -4, duration: 0.42 }, 2.08)
        .to(el.shinRight, { rotation: 6, duration: 0.42 }, 2.08);

      // Touchdown Cushion at t = 2.52s
      tl.add(() => notifySound('land'), 2.52);

      tl.to(el.torso, { y: 12, scaleY: 0.87, scaleX: 1.11, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.torso, { y: 0, scaleY: 1, scaleX: 1, duration: 0.36, ease: bounceEase }, 2.66)
        .to(el.shadow, { scaleX: 1, scaleY: 1, duration: 0.36, ease: 'power2.out' }, 2.66)
        .to(el.legLeft, { rotation: -18, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.shinLeft, { rotation: 26, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.legRight, { rotation: -16, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.shinRight, { rotation: 24, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.legLeft, { rotation: 0, duration: 0.36, ease: 'power2.out' }, 2.66)
        .to(el.shinLeft, { rotation: 0, duration: 0.36, ease: 'power2.out' }, 2.66)
        .to(el.legRight, { rotation: 0, duration: 0.36, ease: 'power2.out' }, 2.66)
        .to(el.shinRight, { rotation: 0, duration: 0.36, ease: 'power2.out' }, 2.66)
        .to(el.wingLeft, { rotation: -16, duration: 0.18, ease: 'power2.out' }, 2.52)
        .to(el.wingLeft, { rotation: 0, duration: 0.34, ease: 'power2.out' }, 2.70)
        .to(el.wingRight, { rotation: 16, duration: 0.18, ease: 'power2.out' }, 2.52)
        .to(el.wingRight, { rotation: 0, duration: 0.34, ease: 'power2.out' }, 2.70)
        .to(el.head, { rotation: 9, y: 4, duration: 0.14, ease: 'power2.out' }, 2.52)
        .to(el.head, { rotation: 0, y: 0, duration: 0.34, ease: 'power2.out' }, 2.66)
        .to(el.tail, { rotation: 16, duration: 0.18, ease: 'power2.out' }, 2.64)
        .to(el.tail, { rotation: 0, duration: 0.36, ease: 'power2.out' }, 2.82)
        // Jambul double spring bounce on landing!
        .to(el.jambul, { rotation: 22, scaleY: 0.92, duration: 0.12, ease: 'power2.out' }, 2.54)
        .to(el.jambul, { rotation: -14, scaleY: 1.06, duration: 0.14, ease: 'power2.inOut' }, 2.66)
        .to(el.jambul, { rotation: 10, scaleY: 0.96, duration: 0.14, ease: 'power2.inOut' }, 2.80)
        .to(el.jambul, { rotation: 0, scaleY: 1, duration: 0.42, ease: 'elastic.out(1.2, 0.4)' }, 2.94);
    }

    // =========================================================================
    // SCREEN SHAKE + FLASH + PHYSICS2D IMPACT SPARKS (FOR STATE 3 KICK)
    // =========================================================================
    function triggerScreenImpactEffects() {
      // 1. White impact flash
      if (flashEl) {
        gsap.killTweensOf(flashEl);
        gsap.fromTo(flashEl,
          { opacity: 0 },
          {
            keyframes: [
              { opacity: 0.72, duration: 0.08, ease: 'power4.out' },
              { opacity: 0, duration: 0.34, ease: 'power2.out' },
            ],
          }
        );
      }

      // 2. Body / Viewport Screen Shake (±6px damped impact shake!)
      if (opts.enableScreenShake) {
        const shakeTarget = document.getElementById('mascot-demo-viewport') || document.getElementById('views-stage') || document.body;
        if (shakeTarget) {
          gsap.killTweensOf(shakeTarget);
          gsap.to(shakeTarget, {
            keyframes: [
              { x: -6, y: 5, duration: 0.045 },
              { x: 6, y: -5, duration: 0.045 },
              { x: -5, y: -4, duration: 0.045 },
              { x: 5, y: 4, duration: 0.045 },
              { x: -3, y: 2, duration: 0.05 },
              { x: 2, y: -2, duration: 0.05 },
              { x: 0, y: 0, duration: 0.08, clearProps: 'transform' },
            ],
            ease: 'none',
            force3D: true,
          });
        }
      }

      // 3. Radial carnival confetti burst using GSAP Physics2DPlugin (or fallback)
      if (particleEl) {
        particleEl.innerHTML = '';
        const colors = ['#E54B86', '#FFB84D', '#FFE066', '#26C6B6', '#7E57C2', '#FF5252', '#FFFFFF'];
        const frag = document.createDocumentFragment();
        const dots = [];
        for (let i = 0; i < 20; i++) {
          const d = document.createElement('span');
          d.className = 'mascot-spark-dot';
          d.style.background = colors[i % colors.length];
          frag.appendChild(d);
          dots.push(d);
        }
        particleEl.appendChild(frag);

        dots.forEach((dot, i) => {
          const angleDeg = (i / dots.length) * 360 + (Math.random() * 14 - 7);
          const velocity = 340 + Math.random() * 320;
          if (plugins.hasPhysics2D) {
            gsap.fromTo(dot,
              { x: 0, y: 0, scale: 0.4, opacity: 1, rotation: 0 },
              {
                duration: 1.05 + Math.random() * 0.35,
                physics2D: {
                  velocity: velocity,
                  angle: angleDeg,
                  gravity: 480,
                },
                rotation: Math.random() * 540 - 270,
                scale: 1.15,
                opacity: 0,
                ease: 'power1.out',
                onComplete: () => { if (dot.parentNode) dot.parentNode.removeChild(dot); },
              }
            );
          } else {
            const rad = (angleDeg * Math.PI) / 180;
            const dist = 160 + Math.random() * 240;
            gsap.fromTo(dot,
              { x: 0, y: 0, scale: 0.4, opacity: 1, rotation: 0 },
              {
                x: Math.cos(rad) * dist,
                y: Math.sin(rad) * dist + 110,
                rotation: Math.random() * 480 - 240,
                scale: 1.15,
                opacity: 0,
                duration: 1.1,
                ease: 'power2.out',
                onComplete: () => { if (dot.parentNode) dot.parentNode.removeChild(dot); },
              }
            );
          }
        });
      }

      if (typeof opts.onImpact === 'function') {
        opts.onImpact();
      }
    }

    // =========================================================================
    // STATE 3: DOUBLE CLICK — LOMPAT, DRIBBLE PAHA 5 DETIK, TENDANG KE LAYAR
    // =========================================================================
    function playDribbleKick() {
      if (isAnimating) return;
      killAllMotion();
      isAnimating = true;
      notifyState('dribble', { label: 'Dribble Paha 5 Detik & Tendangan Super!' });
      setEyesBlink(false);

      const tl = gsap.timeline({
        defaults: { force3D: true },
        onComplete: () => {
          isAnimating = false;
          startIdle(false);
        },
      });
      activeTimeline = tl;

      // ----- 3A. ENTHUSIASTIC JUMP & BALL BOUNCE IN FROM ABOVE (0.00s - 0.50s) -----
      tl.add(() => notifySound('jump'), 0.02);

      // Ball starts high above right side and drops into thigh zone
      tl.set(el.ball, {
        x: 24,
        y: -260,
        scale: 0.72,
        opacity: 0,
        rotation: -140,
        filter: 'blur(0px)',
      }, 0);

      // Mascot excited anticipation hop
      tl.to(el.body, { y: -28, duration: 0.22, ease: 'power2.out' }, 0)
        .to(el.body, { y: 0, duration: 0.24, ease: 'power2.in' }, 0.22)
        .to(el.torso, { scaleY: 1.07, scaleX: 0.94, duration: 0.22, ease: 'power2.out' }, 0)
        .to(el.torso, { scaleY: 0.93, scaleX: 1.06, duration: 0.14, ease: 'power2.out' }, 0.42)
        .to(el.torso, { scaleY: 1, scaleX: 1, duration: 0.14 }, 0.56)
        .to(el.shadow, { scaleX: 0.74, opacity: 0.52, duration: 0.22 }, 0)
        .to(el.shadow, { scaleX: 1.04, opacity: 1, duration: 0.24 }, 0.22)
        .to(el.wingLeft, { rotation: 24, duration: 0.24, ease: 'power2.out' }, 0)
        .to(el.wingRight, { rotation: -24, duration: 0.24, ease: 'power2.out' }, 0)
        // Head looks down intently watching the ball arrive!
        .to(el.head, { rotation: 14, y: 4, duration: 0.34, ease: 'power2.out' }, 0.14)
        .to(el.jambul, { rotation: -16, duration: 0.22, ease: 'power2.out' }, 0.08)
        .to(el.jambul, { rotation: 12, duration: 0.34, ease: 'elastic.out(1.2, 0.4)' }, 0.30)
        // Ball drops down onto thigh height right at t = 0.50s
        .to(el.ball, { opacity: 1, scale: 1, duration: 0.16, ease: 'power1.out' }, 0.06)
        .to(el.ball, { x: 18, y: 4, rotation: 60, duration: 0.44, ease: 'power2.in' }, 0.06);

      // ----- 3B. THIGH / KNEE DRIBBLE — EXACTLY 5.0 SECONDS (t = 0.50s -> 5.50s) -----
      // 10 alternating thigh bounces × 0.475s = 4.75s, followed immediately by 0.25s wind-up -> Strike right at second 5.0!
      const DRIBBLE_START = 0.50;
      const BOUNCE_COUNT = 10;
      const BEAT = 0.475; // 10 * 0.475s = 4.75s + 0.25s wind-up = EXACTLY 5.00s dribble sequence!

      for (let i = 0; i < BOUNCE_COUNT; i++) {
        const t = DRIBBLE_START + i * BEAT;
        const isRightLeg = (i % 2 === 0);
        const thighLift = isRightLeg ? -(64 + (i % 3) * 4) : -(58 + (i % 3) * 5); // -58°..-72°
        const shinBend = isRightLeg ? (48 + (i % 3) * 5) : (44 + (i % 3) * 5);    // +44°..+58°
        const ballHitX = isRightLeg ? 24 : -14;
        const ballNextX = isRightLeg ? -14 : 24;
        const ballPeakX = (ballHitX + ballNextX) * 0.5;
        const secRemaining = Math.max(1, Math.ceil(5 - (i * BEAT)));

        tl.add(() => {
          notifySound('dribble', { step: i, leg: isRightLeg ? 'right' : 'left' });
          if (typeof opts.onDribbleTick === 'function') {
            opts.onDribbleTick(i, BOUNCE_COUNT, secRemaining);
          }
        }, t + 0.05);

        // Active thigh lifts briskly to juggle the ball; opposite leg plants firmly!
        const activeLeg = isRightLeg ? el.legRight : el.legLeft;
        const activeShin = isRightLeg ? el.shinRight : el.shinLeft;
        const plantLeg = isRightLeg ? el.legLeft : el.legRight;
        const plantShin = isRightLeg ? el.shinLeft : el.shinRight;

        tl.to(activeLeg, { rotation: thighLift, y: -5, duration: 0.14, ease: 'power2.out' }, t)
          .to(activeShin, { rotation: shinBend, duration: 0.14, ease: 'power2.out' }, t)
          .to(activeLeg, { rotation: 2, y: 0, duration: 0.28, ease: 'power2.inOut' }, t + 0.16)
          .to(activeShin, { rotation: 4, duration: 0.28, ease: 'power2.inOut' }, t + 0.16)
          .to(plantLeg, { rotation: isRightLeg ? 8 : -6, y: 0, duration: 0.16, ease: 'sine.out' }, t)
          .to(plantShin, { rotation: isRightLeg ? -4 : 6, duration: 0.16, ease: 'sine.out' }, t);

        // Torso balance lean + squash/rebound
        tl.to(el.torso, {
          rotation: isRightLeg ? -6 : 6,
          y: -5,
          scaleY: 1.03,
          scaleX: 0.98,
          duration: 0.15,
          ease: 'power2.out',
        }, t)
          .to(el.torso, {
            rotation: isRightLeg ? 2 : -2,
            y: 3,
            scaleY: 0.97,
            scaleX: 1.03,
            duration: 0.26,
            ease: 'sine.inOut',
          }, t + 0.16);

        // Body rhythmic hop + shadow response
        tl.to(el.body, { y: -9, x: isRightLeg ? -4 : 4, duration: 0.14, ease: 'power2.out' }, t)
          .to(el.body, { y: 0, x: 0, duration: 0.28, ease: 'power2.in' }, t + 0.16)
          .to(el.shadow, { scaleX: 0.88, opacity: 0.72, duration: 0.14 }, t)
          .to(el.shadow, { scaleX: 1.02, opacity: 1, duration: 0.28 }, t + 0.16);

        // Wings spread & flutter actively for stabilization
        tl.to(el.wingLeft, { rotation: isRightLeg ? 18 : -8, scaleY: 1.04, duration: 0.18, ease: 'sine.inOut' }, t)
          .to(el.wingLeft, { rotation: isRightLeg ? -4 : 16, scaleY: 0.98, duration: 0.24, ease: 'sine.inOut' }, t + 0.19)
          .to(el.wingRight, { rotation: isRightLeg ? 8 : -18, scaleY: 1.04, duration: 0.18, ease: 'sine.inOut' }, t)
          .to(el.wingRight, { rotation: isRightLeg ? -16 : 4, scaleY: 0.98, duration: 0.24, ease: 'sine.inOut' }, t + 0.19);

        // Tail counterbalance (0.15s lag)
        tl.to(el.tail, { rotation: isRightLeg ? 15 : -13, duration: 0.26, ease: 'sine.inOut' }, t + 0.15);

        // Head focused down on the ball + subtle rhythmic nod
        tl.to(el.head, {
          rotation: isRightLeg ? 16 : 10,
          y: 6,
          duration: 0.14,
          ease: 'power2.out',
        }, t)
          .to(el.head, {
            rotation: isRightLeg ? 12 : 15,
            y: 3,
            duration: 0.26,
            ease: 'sine.inOut',
          }, t + 0.16);

        // JAMBUL springs up & down on EVERY single thigh impact!
        tl.to(el.jambul, { rotation: -18, scaleY: 0.93, duration: 0.10, ease: 'power2.out' }, t + 0.04)
          .to(el.jambul, { rotation: 14, scaleY: 1.06, duration: 0.32, ease: 'elastic.out(1.2, 0.4)' }, t + 0.14);

        // Soccer ball rhythmic arc from active thigh upward, then down to next thigh (or kick sweet spot on final beat!)
        const isLastBounce = (i === BOUNCE_COUNT - 1);
        const endX = isLastBounce ? 26 : ballNextX;
        const endY = isLastBounce ? -38 : 4; // Final toss floats neatly in front for the 0.25s wind-up!
        const peakY = isLastBounce ? -118 : -96;

        // Subtle impact squash on thigh hit
        tl.to(el.ball, { scaleX: 1.13, scaleY: 0.87, duration: 0.06, ease: 'power2.out' }, t + 0.02)
          .to(el.ball, {
            x: ballPeakX,
            y: peakY,
            scaleX: 0.95,
            scaleY: 1.06,
            rotation: `+=${isRightLeg ? 150 : -140}`,
            duration: 0.20,
            ease: 'power2.out',
          }, t + 0.08)
          .to(el.ball, {
            x: endX,
            y: endY,
            scaleX: 1,
            scaleY: 1,
            rotation: `+=${isRightLeg ? 130 : -125}`,
            duration: 0.19,
            ease: isLastBounce ? 'sine.out' : 'power2.in',
          }, t + 0.28);
      }

      // ----- 3C. WIND-UP / AYUN BALIK (t = 5.25s -> 5.50s, exact 0.25s) -----
      const WINDUP_T = DRIBBLE_START + BOUNCE_COUNT * BEAT; // 5.25s (4.75s into dribble)
      tl.to(el.legRight, { rotation: 34, y: 2, duration: 0.24, ease: 'power2.inOut' }, WINDUP_T)
        .to(el.shinRight, { rotation: 38, duration: 0.24, ease: 'power2.inOut' }, WINDUP_T)
        .to(el.legLeft, { rotation: -12, y: 0, duration: 0.24, ease: 'power2.out' }, WINDUP_T)
        .to(el.shinLeft, { rotation: 14, duration: 0.24, ease: 'power2.out' }, WINDUP_T)
        .to(el.torso, { rotation: -15, y: 4, scaleY: 1.06, scaleX: 0.94, duration: 0.24, ease: 'power2.inOut' }, WINDUP_T)
        .to(el.body, { x: -12, y: -4, duration: 0.24, ease: 'power2.out' }, WINDUP_T)
        .to(el.wingLeft, { rotation: 32, scaleY: 1.06, duration: 0.24, ease: 'power2.out' }, WINDUP_T)
        .to(el.wingRight, { rotation: -32, scaleY: 1.06, duration: 0.24, ease: 'power2.out' }, WINDUP_T)
        .to(el.head, { rotation: 8, y: 2, duration: 0.22 }, WINDUP_T)
        .to(el.jambul, { rotation: -26, scaleY: 0.92, duration: 0.22, ease: 'power2.out' }, WINDUP_T)
        .to(el.tail, { rotation: -22, duration: 0.22 }, WINDUP_T + 0.06)
        // Ball floats briefly right in the strike sweet spot
        .to(el.ball, { x: 30, y: -12, rotation: '+=65', duration: 0.24, ease: 'sine.inOut' }, WINDUP_T);

      // ----- 3D. POWER KICK & 1x -> 12x SCREEN IMPACT (t = 5.50s = EXACT SECOND 5.0 OF DRIBBLE!) -----
      const KICK_T = WINDUP_T + 0.25; // 5.50s
      tl.add(() => {
        notifyState('kick', { label: 'GOOOAL!! Tendangan Super ke Layar!' });
        notifySound('kick');
      }, KICK_T);

      // Explosive forward leg whip + full-body follow-through!
      tl.to(el.legRight, { rotation: -74, y: -8, duration: 0.14, ease: 'power4.out' }, KICK_T)
        .to(el.shinRight, { rotation: -10, duration: 0.14, ease: 'power4.out' }, KICK_T)
        .to(el.torso, { rotation: 14, y: -8, scaleY: 1.08, scaleX: 0.93, duration: 0.16, ease: 'power3.out' }, KICK_T)
        .to(el.body, { x: 14, y: -14, duration: 0.16, ease: 'power3.out' }, KICK_T)
        .to(el.wingLeft, { rotation: -18, duration: 0.18, ease: 'power3.out' }, KICK_T)
        .to(el.wingRight, { rotation: 18, duration: 0.18, ease: 'power3.out' }, KICK_T)
        .to(el.head, { rotation: -6, y: -2, duration: 0.18, ease: 'power2.out' }, KICK_T)
        .to(el.jambul, { rotation: 28, scaleY: 1.08, duration: 0.16, ease: 'power3.out' }, KICK_T + 0.03)
        .to(el.jambul, { rotation: -10, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.2, 0.4)' }, KICK_T + 0.19)
        .to(el.tail, { rotation: 24, duration: 0.22, ease: 'power2.out' }, KICK_T + 0.12);

      // BALL ROCKETS STRAIGHT AT SCREEN: scale 1 -> 12x with high-speed spin + CSS motion blur!
      tl.to(el.ball, {
        x: -36,
        y: -76,
        scale: 12,
        rotation: '+=980',
        filter: 'blur(6px) drop-shadow(0 20px 30px rgba(18,8,42,0.5))',
        duration: 0.42,
        ease: 'power3.in',
      }, KICK_T + 0.04);

      // IMPACT AT GLASS SCREEN (t = KICK_T + 0.46s): Screen Shake (±6px), White Flash, Particles!
      const IMPACT_T = KICK_T + 0.46;
      tl.add(() => triggerScreenImpactEffects(), IMPACT_T);

      // Ball slams briefly, then fades and drops down off the screen
      tl.to(el.ball, {
        scaleX: 12.8,
        scaleY: 10.6,
        filter: 'blur(3px)',
        duration: 0.08,
        ease: 'power2.out',
      }, IMPACT_T)
        .to(el.ball, {
          y: 340,
          scaleX: 9.5,
          scaleY: 9.5,
          rotation: '+=240',
          opacity: 0,
          filter: 'blur(1px)',
          duration: 0.52,
          ease: 'power2.in',
        }, IMPACT_T + 0.08);

      // ----- 3E. JOYFUL CELEBRATION WITH WINGS RAISED HIGH (0.80s) -> SMOOTH RETURN TO IDLE -----
      const CELEB_T = IMPACT_T + 0.18;
      tl.add(() => {
        notifyState('celebrate', { label: 'Selebrasi Kemenangan!' });
        setEyesBlink(true); // joyful smiling eyes!
      }, CELEB_T);

      tl.to(el.body, { x: 0, y: -22, duration: 0.22, ease: 'power2.out' }, CELEB_T)
        .to(el.body, { y: 0, duration: 0.24, ease: 'power2.in' }, CELEB_T + 0.22)
        .to(el.body, { y: -14, duration: 0.18, ease: 'power2.out' }, CELEB_T + 0.46)
        .to(el.body, { y: 0, duration: 0.18, ease: 'power2.in' }, CELEB_T + 0.64)
        .to(el.shadow, { scaleX: 0.82, opacity: 0.64, duration: 0.22 }, CELEB_T)
        .to(el.shadow, { scaleX: 1, opacity: 1, duration: 0.24 }, CELEB_T + 0.22)
        .to(el.torso, { rotation: 0, y: 0, scaleY: 1.05, scaleX: 0.96, duration: 0.24, ease: 'power2.out' }, CELEB_T)
        .to(el.torso, { scaleY: 1, scaleX: 1, duration: 0.3, ease: 'power2.out' }, CELEB_T + 0.48)
        .to(el.legLeft, { rotation: 0, y: 0, duration: 0.24, ease: 'power2.out' }, CELEB_T)
        .to(el.shinLeft, { rotation: 0, duration: 0.24, ease: 'power2.out' }, CELEB_T)
        .to(el.legRight, { rotation: 0, y: 0, duration: 0.24, ease: 'power2.out' }, CELEB_T)
        .to(el.shinRight, { rotation: 0, duration: 0.24, ease: 'power2.out' }, CELEB_T)
        // Both wings raised high & fluttering cheerfully for 0.80s!
        .to(el.wingLeft, { rotation: 36, scaleY: 1.06, duration: 0.20, ease: snapEase }, CELEB_T)
        .to(el.wingLeft, { rotation: 22, duration: 0.18, ease: 'sine.inOut' }, CELEB_T + 0.22)
        .to(el.wingLeft, { rotation: 36, duration: 0.18, ease: 'sine.inOut' }, CELEB_T + 0.40)
        .to(el.wingLeft, { rotation: 16, scaleY: 1, duration: 0.22, ease: 'sine.out' }, CELEB_T + 0.58)
        .to(el.wingRight, { rotation: -36, scaleY: 1.06, duration: 0.20, ease: snapEase }, CELEB_T)
        .to(el.wingRight, { rotation: -22, duration: 0.18, ease: 'sine.inOut' }, CELEB_T + 0.22)
        .to(el.wingRight, { rotation: -36, duration: 0.18, ease: 'sine.inOut' }, CELEB_T + 0.40)
        .to(el.wingRight, { rotation: -16, scaleY: 1, duration: 0.22, ease: 'sine.out' }, CELEB_T + 0.58)
        .to(el.head, { rotation: -8, y: -3, duration: 0.24, ease: 'sine.inOut' }, CELEB_T)
        .to(el.head, { rotation: 7, y: -1, duration: 0.26, ease: 'sine.inOut' }, CELEB_T + 0.26)
        .to(el.head, { rotation: 0, y: 0, duration: 0.28, ease: 'sine.out' }, CELEB_T + 0.52)
        .to(el.jambul, { rotation: 18, duration: 0.22, ease: 'elastic.out(1.2, 0.4)' }, CELEB_T + 0.06)
        .to(el.jambul, { rotation: -14, duration: 0.26, ease: 'elastic.out(1.2, 0.4)' }, CELEB_T + 0.30)
        .to(el.jambul, { rotation: 0, duration: 0.32, ease: 'elastic.out(1.2, 0.4)' }, CELEB_T + 0.54)
        .to(el.tail, { rotation: -18, duration: 0.2, ease: 'sine.inOut' }, CELEB_T + 0.10)
        .to(el.tail, { rotation: 18, duration: 0.2, ease: 'sine.inOut' }, CELEB_T + 0.30)
        .to(el.tail, { rotation: 0, duration: 0.25, ease: 'sine.out' }, CELEB_T + 0.52);

      tl.add(() => setEyesBlink(false), CELEB_T + 0.78);
    }

    // =========================================================================
    // CLICK DEBOUNCE (250ms) + STATE LOCK
    // =========================================================================
    function handlePointerClick(e) {
      if (!opts.interactive || isAnimating) return;
      if (e) e.preventDefault();

      clickCount += 1;
      if (clickCount === 1) {
        clickTimer = setTimeout(() => {
          clickCount = 0;
          clickTimer = null;
          if (!isAnimating) playFlySalto();
        }, CLICK_DEBOUNCE_MS);
      } else if (clickCount >= 2) {
        if (clickTimer) {
          clearTimeout(clickTimer);
          clickTimer = null;
        }
        clickCount = 0;
        if (!isAnimating) playDribbleKick();
      }
    }

    function handleKeyDown(e) {
      if (!opts.interactive || isAnimating) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        playFlySalto();
      } else if (e.key === ' ' || (e.key === 'Enter' && e.shiftKey)) {
        e.preventDefault();
        playDribbleKick();
      }
    }

    if (opts.interactive) {
      el.container.addEventListener('click', handlePointerClick);
      el.container.addEventListener('keydown', handleKeyDown);
    }

    // Start IDLE immediately on mount
    startIdle(true);

    return {
      getState: () => currentState,
      isBusy: () => isAnimating,
      setIdle: () => startIdle(false),
      playFlySalto: () => playFlySalto(),
      playDribbleKick: () => playDribbleKick(),
      destroy: () => {
        if (clickTimer) clearTimeout(clickTimer);
        killAllMotion();
        el.container.removeEventListener('click', handlePointerClick);
        el.container.removeEventListener('keydown', handleKeyDown);
      },
    };
  }

  // Mount dynamically into any host container (used by main OLIMIPADE 2027 website)
  function mount(hostElOrId, options) {
    const host = typeof hostElOrId === 'string' ? document.getElementById(hostElOrId) : hostElOrId;
    if (!host) return null;
    const opts = Object.assign({
      assetBase: 'assets/mascot',
      useCanonicalIds: true,
    }, options || {});

    host.innerHTML = buildMascotMarkup(opts.assetBase, opts.useCanonicalIds);
    const container = host.querySelector('.mascot-container');
    return createController(container, opts);
  }

  // Standalone auto-init for mascot/index.html + Debug Panel bindings
  function initStandalonePage() {
    if (!document.body.classList.contains('mascot-standalone-page')) return;
    const container = document.getElementById('mascot-container');
    if (!container) return;

    const stateLabel = document.getElementById('debug-state-label');
    const stateDot = document.getElementById('debug-state-dot');
    const cmdButtons = Array.from(document.querySelectorAll('[data-mascot-cmd]'));
    const bgToggleBtn = document.getElementById('btn-toggle-bg');

    function syncDebugUi(state) {
      if (stateLabel) {
        const pretty = {
          idle: 'State: IDLE',
          fly: 'State: TERBANG & SALTO 360°',
          dribble: 'State: DRIBBLE PAHA (5 DETIK)',
          kick: 'State: TENDANGAN KE LAYAR!',
          celebrate: 'State: SELEBRASI',
        };
        stateLabel.textContent = pretty[state] || ('State: ' + state.toUpperCase());
      }
      if (stateDot) {
        stateDot.classList.toggle('is-busy', state !== 'idle');
      }
      cmdButtons.forEach((btn) => {
        const cmd = btn.getAttribute('data-mascot-cmd');
        const active = (cmd === 'idle' && state === 'idle')
          || (cmd === 'fly' && state === 'fly')
          || (cmd === 'dribble' && (state === 'dribble' || state === 'kick' || state === 'celebrate'));
        btn.classList.toggle('is-active', active);
      });
    }

    const ctrl = createController(container, {
      interactive: true,
      enableScreenShake: true,
      onStateChange: (st) => syncDebugUi(st),
    });

    cmdButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!ctrl) return;
        const cmd = btn.getAttribute('data-mascot-cmd');
        if (cmd === 'idle') {
          ctrl.setIdle();
        } else if (cmd === 'fly') {
          if (ctrl.isBusy()) ctrl.setIdle();
          setTimeout(() => ctrl.playFlySalto(), 40);
        } else if (cmd === 'dribble') {
          if (ctrl.isBusy()) ctrl.setIdle();
          setTimeout(() => ctrl.playDribbleKick(), 40);
        }
      });
    });

    if (bgToggleBtn) {
      bgToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('bg-dark');
        document.body.classList.toggle('bg-transparent', !isDark);
        bgToggleBtn.setAttribute('data-bg-mode', isDark ? 'dark' : 'transparent');
        bgToggleBtn.textContent = isDark ? 'Latar: Gelap' : 'Latar: Transparan';
      });
    }

    global.OLIMPIADE_MASCOT_STANDALONE = ctrl;
  }

  global.OLIMPIADE_MASCOT = {
    mount,
    attach: createController,
    buildMascotMarkup,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStandalonePage);
  } else {
    initStandalonePage();
  }
})(window);
