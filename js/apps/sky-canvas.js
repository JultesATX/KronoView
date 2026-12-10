(function () {
  "use strict";

  const PALETTES = {
    clearDay: ["#0f5ec4", "#2b86e3", "#64b5f6", "#a6d8ff"],
    sunset: ["#192242", "#473b6b", "#9c5268", "#e88d67"],
    clearNight: ["#040814", "#0b1736", "#152954", "#213c73"],
    cloudy: ["#2c3a4f", "#455873", "#657b96", "#8399b3"],
    rain: ["#131c29", "#213045", "#324661", "#445c7a"],
    snow: ["#243952", "#415f80", "#6c8cab", "#9cb6cf"],
    thunderstorm: ["#090d17", "#141d30", "#222f4a", "#324366"]
  };

  function resolveSkyForHour(skyKind) {
    if (skyKind !== "clearDay") {
      return skyKind;
    }
    const now = new Date();
    const minutesOfDay = now.getHours() * 60 + now.getMinutes();
    const startSunset = 17 * 60 + 30; // 17:30
    const startNight = 18 * 60;
    if (minutesOfDay >= startNight || minutesOfDay < 6 * 60) {
      return "clearNight";
    }
    if (minutesOfDay >= startSunset) {
      return "sunset";
    }
    return "clearDay";
  }

  function createSkyRenderer(canvasId, isVisibleFn) {
    let currentSky = resolveSkyForHour("clearDay");
    let target = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let lastTime = 0;

    let particles = [];
    let bgParticles = [];
    let clouds = [];
    let shootingStars = [];
    let splashes = [];
    let bolts = [];

    let flashAlpha = 0;
    let nextFlashTimer = 3.2;
    let nextShootingStarTimer = 4.5;
    let lastModeKey = "";

    function rand(min, max) {
      return Math.random() * (max - min) + min;
    }

    function collectTarget() {
      const canvas = document.getElementById(canvasId);
      if (!canvas || !canvas.isConnected) {
        target = null;
        return false;
      }
      const ctx = canvas.getContext("2d");
      target = ctx ? { canvas, ctx } : null;
      return Boolean(target);
    }

    function isBackdropActive() {
      return collectTarget() && isVisibleFn();
    }

    function getCurrentModeKey() {
      return `${canvasId}|${currentSky}`;
    }

    function resizeCanvas() {
      if (!target) return false;
      const nextWidth = Math.max(1, Math.floor(window.innerWidth));
      const nextHeight = Math.max(1, Math.floor(window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const sizeChanged = nextWidth !== width || nextHeight !== height || nextDpr !== dpr;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      const canvasWidth = Math.floor(width * dpr);
      const canvasHeight = Math.floor(height * dpr);
      if (target.canvas.width !== canvasWidth || target.canvas.height !== canvasHeight) {
        target.canvas.width = canvasWidth;
        target.canvas.height = canvasHeight;
      }
      target.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return sizeChanged;
    }

  function createCloudPuffs(rx, ry, count = 6) {
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const ratio = i / Math.max(1, count - 1) - 0.5;
      puffs.push({
        ox: ratio * rx * 1.15 + rand(-rx * 0.08, rx * 0.08),
        oy: rand(-ry * 0.35, ry * 0.25) - (1 - Math.abs(ratio) * 1.6) * ry * 0.25,
        r: ry * rand(0.65, 1.15)
      });
    }
    return puffs;
  }

  function rebuildScene() {
    particles = [];
    bgParticles = [];
    clouds = [];
    shootingStars = [];
    splashes = [];
    bolts = [];
    flashAlpha = 0;

    if (currentSky === "clearDay") {
      // Motas luminosas flotantes en dos planos de profundidad
      for (let i = 0; i < 34; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height * 0.85),
          r: rand(1.1, 3.4),
          vx: rand(6, 18),
          vy: rand(-4, 4),
          alpha: rand(0.14, 0.42),
          phase: rand(0, Math.PI * 2)
        });
      }
      // Cirros altos translúcidos muy suaves
      for (let i = 0; i < 4; i++) {
        const rx = rand(180, 320);
        const ry = rand(32, 58);
        clouds.push({
          x: rand(-width * 0.2, width * 1.1),
          y: rand(height * 0.08, height * 0.42),
          rx,
          ry,
          speed: rand(4, 10),
          alpha: rand(0.06, 0.13),
          puffs: createCloudPuffs(rx, ry, 5)
        });
      }
    } else if (currentSky === "sunset") {
      for (let i = 0; i < 9; i++) {
        const rx = rand(170, 330);
        const ry = rand(38, 76);
        clouds.push({
          x: rand(-width * 0.25, width * 1.1),
          y: rand(height * 0.08, height * 0.62),
          rx,
          ry,
          speed: rand(6, 16),
          alpha: rand(0.14, 0.28),
          warm: i % 2 === 0,
          puffs: createCloudPuffs(rx, ry, 6)
        });
      }
      for (let i = 0; i < 32; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height * 0.52),
          r: rand(0.7, 1.8),
          twinkleSpeed: rand(1.2, 2.8),
          phase: rand(0, Math.PI * 2)
        });
      }
    } else if (currentSky === "clearNight") {
      // Estrellas de fondo y estrellas brillantes con destello en cruz
      for (let i = 0; i < 110; i++) {
        const bright = i < 16;
        particles.push({
          x: rand(0, width),
          y: rand(0, height * 0.84),
          r: bright ? rand(1.6, 2.5) : rand(0.6, 1.5),
          bright,
          tint: i % 5 === 0 ? "190, 220, 255" : i % 7 === 0 ? "255, 240, 215" : "255, 255, 255",
          twinkleSpeed: rand(1.1, 3.6),
          phase: rand(0, Math.PI * 2)
        });
      }
    } else if (currentSky === "cloudy") {
      for (let i = 0; i < 10; i++) {
        const isFront = i >= 5;
        const rx = isFront ? rand(180, 320) : rand(130, 240);
        const ry = isFront ? rand(54, 96) : rand(38, 70);
        clouds.push({
          x: rand(-width * 0.3, width * 1.1),
          y: rand(height * 0.04, height * 0.62),
          rx,
          ry,
          speed: isFront ? rand(12, 24) : rand(5, 11),
          alpha: isFront ? rand(0.18, 0.32) : rand(0.09, 0.17),
          puffs: createCloudPuffs(rx, ry, 7)
        });
      }
    } else if (currentSky === "rain" || currentSky === "thunderstorm") {
      const isStorm = currentSky === "thunderstorm";
      // Nubes densas superiores con profundidad
      for (let i = 0; i < 8; i++) {
        const rx = rand(200, 360);
        const ry = rand(52, 92);
        clouds.push({
          x: rand(-width * 0.25, width * 1.1),
          y: rand(-10, height * 0.24),
          rx,
          ry,
          speed: rand(10, 22),
          alpha: isStorm ? rand(0.22, 0.38) : rand(0.14, 0.26),
          puffs: createCloudPuffs(rx, ry, 7)
        });
      }
      // Capa lejana de lluvia fina (paralaje)
      const bgCount = isStorm ? 95 : 65;
      for (let i = 0; i < bgCount; i++) {
        bgParticles.push({
          x: rand(-60, width + 60),
          y: rand(0, height),
          len: rand(10, 18),
          speed: rand(380, 540),
          drift: rand(55, 85),
          alpha: rand(0.1, 0.22)
        });
      }
      // Capa cercana de lluvia intensa
      const fgCount = isStorm ? 120 : 85;
      for (let i = 0; i < fgCount; i++) {
        particles.push({
          x: rand(-60, width + 60),
          y: rand(0, height),
          len: rand(18, 34),
          speed: rand(640, 980),
          drift: rand(95, 150),
          alpha: rand(0.26, 0.58)
        });
      }
    } else if (currentSky === "snow") {
      // Copos lejanos desenfocados
      for (let i = 0; i < 45; i++) {
        bgParticles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(1.1, 2.2),
          speed: rand(16, 32),
          swayAmp: rand(10, 22),
          swayFreq: rand(0.6, 1.3),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.22, 0.45)
        });
      }
      // Copos cercanos luminosos
      for (let i = 0; i < 60; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(2.2, 4.8),
          speed: rand(34, 72),
          swayAmp: rand(18, 42),
          swayFreq: rand(0.9, 2.1),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.5, 0.92)
        });
      }
    }
  }

  function spawnLightningBolt() {
    const startX = rand(width * 0.15, width * 0.85);
    let x = startX;
    let y = rand(0, height * 0.14);
    const segments = [{ x, y }];
    const steps = Math.floor(rand(8, 14));
    const stepY = (height * rand(0.45, 0.72)) / steps;

    for (let i = 0; i < steps; i++) {
      x += rand(-36, 36);
      y += stepY;
      segments.push({ x, y });
    }
    bolts.push({
      segments,
      alpha: 0.95,
      glowX: startX,
      glowY: height * 0.15
    });
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: rand(width * 0.15, width * 0.95),
      y: rand(height * 0.04, height * 0.34),
      vx: -rand(460, 720),
      vy: rand(180, 310),
      len: rand(75, 135),
      life: 1
    });
  }

  function drawSkyGradient(ctx) {
    const [top, mid1, mid2, bottom] = PALETTES[currentSky] || PALETTES.clearDay;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, top);
    grad.addColorStop(0.38, mid1);
    grad.addColorStop(0.74, mid2);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawVolumetricCloud(ctx, c, tintTop = "255, 255, 255", tintBottom = "210, 224, 245") {
    c.puffs.forEach((p) => {
      const px = c.x + p.ox;
      const py = c.y + p.oy;
      const g = ctx.createRadialGradient(px, py - p.r * 0.25, p.r * 0.12, px, py, p.r);
      g.addColorStop(0, `rgba(${tintTop}, ${c.alpha.toFixed(3)})`);
      g.addColorStop(0.58, `rgba(${tintBottom}, ${(c.alpha * 0.55).toFixed(3)})`);
      g.addColorStop(1, `rgba(${tintBottom}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawClearDay(ctx, t) {
    const sunX = width * 0.82;
    const sunY = height * 0.14;
    const pulse = 1 + Math.sin(t * 0.9) * 0.04;

    // Halo solar atmosférico
    const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, Math.max(width, height) * 0.64 * pulse);
    halo.addColorStop(0, "rgba(255, 252, 224, 0.85)");
    halo.addColorStop(0.14, "rgba(255, 236, 168, 0.44)");
    halo.addColorStop(0.42, "rgba(135, 206, 250, 0.14)");
    halo.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // Rayos de luz diagonales sutiles
    ctx.save();
    ctx.translate(sunX, sunY);
    for (let i = 0; i < 5; i++) {
      const angle = 2.05 + i * 0.22 + Math.sin(t * 0.35 + i) * 0.04;
      const rayLen = Math.max(width, height) * 0.78;
      const rayW = 55 + i * 18;
      ctx.save();
      ctx.rotate(angle);
      const rg = ctx.createLinearGradient(0, 0, rayLen, 0);
      rg.addColorStop(0, "rgba(255, 250, 220, 0.11)");
      rg.addColorStop(0.55, "rgba(255, 250, 220, 0.03)");
      rg.addColorStop(1, "rgba(255, 250, 220, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(rayLen, -rayW);
      ctx.lineTo(rayLen, rayW);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    clouds.forEach((c) => drawVolumetricCloud(ctx, c, "255, 255, 255", "225, 242, 255"));

    particles.forEach((p) => {
      const a = p.alpha * (0.6 + 0.4 * Math.sin(t * 1.4 + p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 252, 232, ${a.toFixed(3)})`;
      ctx.fill();
    });
  }

  function drawSunset(ctx, t) {
    const sunX = width * 0.5;
    const sunY = height * 0.84;

    const horizonGlow = ctx.createRadialGradient(
      sunX,
      sunY,
      10,
      sunX,
      sunY,
      Math.max(width, height) * 0.78
    );
    horizonGlow.addColorStop(0, "rgba(254, 215, 130, 0.55)");
    horizonGlow.addColorStop(0.26, "rgba(251, 146, 60, 0.34)");
    horizonGlow.addColorStop(0.56, "rgba(236, 72, 153, 0.16)");
    horizonGlow.addColorStop(1, "rgba(25, 34, 66, 0)");
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, width, height);

    clouds.forEach((c) => {
      if (c.warm) {
        drawVolumetricCloud(ctx, c, "253, 186, 116", "219, 112, 147");
      } else {
        drawVolumetricCloud(ctx, c, "226, 232, 255", "148, 163, 204");
      }
    });

    particles.forEach((s) => {
      const alpha = 0.14 + 0.42 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 235, ${alpha.toFixed(3)})`;
      ctx.fill();
    });
  }

  function drawClearNight(ctx, t) {
    // Resplandor lunar suave arriba a la derecha
    const moonX = width * 0.81;
    const moonY = height * 0.16;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, Math.max(width, height) * 0.42);
    moonGlow.addColorStop(0, "rgba(219, 234, 254, 0.24)");
    moonGlow.addColorStop(0.35, "rgba(147, 197, 253, 0.08)");
    moonGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, width, height);

    // Banda diagonal muy sutil tipo Vía Láctea
    ctx.save();
    ctx.translate(width * 0.5, height * 0.35);
    ctx.rotate(-0.38);
    const nebula = ctx.createLinearGradient(0, -140, 0, 140);
    nebula.addColorStop(0, "rgba(99, 102, 241, 0)");
    nebula.addColorStop(0.5, "rgba(129, 140, 248, 0.055)");
    nebula.addColorStop(1, "rgba(99, 102, 241, 0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(-width, -140, width * 2, 280);
    ctx.restore();

    // Estrellas titilantes
    particles.forEach((s) => {
      const pulse = 0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase);
      const alpha = s.bright ? 0.45 + 0.55 * pulse : 0.18 + 0.62 * pulse;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
      ctx.fill();

      if (s.bright && pulse > 0.65) {
        const flare = s.r * 3.4 * pulse;
        ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - flare, s.y);
        ctx.lineTo(s.x + flare, s.y);
        ctx.moveTo(s.x, s.y - flare);
        ctx.lineTo(s.x, s.y + flare);
        ctx.stroke();
      }
    });

    // Estrellas fugaces ocasionales
    shootingStars.forEach((st) => {
      const tailX = st.x - st.vx * 0.16;
      const tailY = st.y - st.vy * 0.16;
      const sg = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      sg.addColorStop(0, `rgba(255, 255, 255, ${(st.life * 0.9).toFixed(3)})`);
      sg.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.strokeStyle = sg;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    });
  }

  function drawClouds(ctx) {
    clouds.forEach((c) => {
      drawVolumetricCloud(ctx, c, "248, 250, 252", "186, 202, 224");
    });
  }

  function drawRain(ctx) {
    const isStorm = currentSky === "thunderstorm";

    // Nubes densas de tormenta/lluvia
    clouds.forEach((c) => {
      drawVolumetricCloud(
        ctx,
        c,
        isStorm ? "71, 85, 115" : "120, 140, 168",
        isStorm ? "25, 34, 54" : "58, 76, 102"
      );
    });

    // Rayos ramificados
    bolts.forEach((b) => {
      const flashGlow = ctx.createRadialGradient(b.glowX, b.glowY, 10, b.glowX, b.glowY, width * 0.55);
      flashGlow.addColorStop(0, `rgba(191, 219, 254, ${(b.alpha * 0.35).toFixed(3)})`);
      flashGlow.addColorStop(1, "rgba(191, 219, 254, 0)");
      ctx.fillStyle = flashGlow;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = `rgba(239, 246, 255, ${b.alpha.toFixed(3)})`;
      ctx.shadowColor = "rgba(147, 197, 253, 0.95)";
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      b.segments.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    });

    // Lluvia lejana
    ctx.lineCap = "round";
    bgParticles.forEach((r) => {
      ctx.strokeStyle = `rgba(190, 215, 248, ${r.alpha})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x + r.drift * 0.032, r.y + r.len);
      ctx.stroke();
    });

    // Lluvia cercana
    particles.forEach((r) => {
      ctx.strokeStyle = `rgba(220, 236, 255, ${r.alpha})`;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x + r.drift * 0.035, r.y + r.len);
      ctx.stroke();
    });

    // Salpicaduras sutiles en la parte inferior
    splashes.forEach((sp) => {
      ctx.strokeStyle = `rgba(219, 234, 254, ${(sp.life * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.r * 2.2, sp.r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    if (isStorm && flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(235, 245, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawSnow(ctx, t) {
    bgParticles.forEach((f) => {
      const swayX = f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
      ctx.beginPath();
      ctx.arc(swayX, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(241, 245, 249, ${f.alpha})`;
      ctx.fill();
    });

    particles.forEach((f) => {
      const swayX = f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
      const g = ctx.createRadialGradient(swayX, f.y, 0, swayX, f.y, f.r * 1.4);
      g.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
      g.addColorStop(0.65, `rgba(240, 249, 255, ${(f.alpha * 0.7).toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(swayX, f.y, f.r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function update(dt) {
    if (currentSky === "clearDay") {
      particles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x > width + 12) p.x = -12;
      });
      clouds.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x - c.rx > width + 60) c.x = -c.rx - 60;
      });
    } else if (currentSky === "clearNight") {
      nextShootingStarTimer -= dt;
      if (nextShootingStarTimer <= 0) {
        spawnShootingStar();
        nextShootingStarTimer = rand(5.5, 13.0);
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.life -= dt * 1.15;
        if (st.life <= 0) shootingStars.splice(i, 1);
      }
    } else if (currentSky === "sunset" || currentSky === "cloudy") {
      clouds.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x - c.rx > width + 60) c.x = -c.rx - 60;
      });
    } else if (currentSky === "rain" || currentSky === "thunderstorm") {
      clouds.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x - c.rx > width + 80) c.x = -c.rx - 80;
      });

      bgParticles.forEach((r) => {
        r.y += r.speed * dt;
        r.x += r.drift * dt;
        if (r.y > height + 24) {
          r.y = -24;
          r.x = rand(-60, width + 60);
        }
      });

      particles.forEach((r) => {
        r.y += r.speed * dt;
        r.x += r.drift * dt;
        if (r.y > height - 6) {
          if (splashes.length < 36 && Math.random() < 0.25) {
            splashes.push({ x: r.x, y: height - rand(4, 18), r: 1.5, life: 1 });
          }
          r.y = -32;
          r.x = rand(-60, width + 60);
        }
      });

      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i];
        sp.r += dt * 16;
        sp.life -= dt * 3.4;
        if (sp.life <= 0) splashes.splice(i, 1);
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        bolts[i].alpha -= dt * 3.2;
        if (bolts[i].alpha <= 0) bolts.splice(i, 1);
      }

      if (currentSky === "thunderstorm") {
        nextFlashTimer -= dt;
        if (nextFlashTimer <= 0) {
          flashAlpha = rand(0.28, 0.52);
          spawnLightningBolt();
          nextFlashTimer = rand(3.5, 8.5);
        }
        if (flashAlpha > 0) {
          flashAlpha = Math.max(0, flashAlpha - dt * 2.1);
        }
      }
    } else if (currentSky === "snow") {
      bgParticles.forEach((f) => {
        f.y += f.speed * dt;
        if (f.y > height + 10) {
          f.y = -10;
          f.x = rand(0, width);
        }
      });
      particles.forEach((f) => {
        f.y += f.speed * dt;
        if (f.y > height + 12) {
          f.y = -12;
          f.x = rand(0, width);
        }
      });
    }
  }

  function renderToContext(ctx, nowMs) {
    const t = nowMs / 1000;
    drawSkyGradient(ctx);
    if (currentSky === "clearDay") drawClearDay(ctx, t);
    else if (currentSky === "sunset") drawSunset(ctx, t);
    else if (currentSky === "clearNight") drawClearNight(ctx, t);
    else if (currentSky === "cloudy") drawClouds(ctx);
    else if (currentSky === "rain" || currentSky === "thunderstorm") drawRain(ctx);
    else if (currentSky === "snow") drawSnow(ctx, t);
  }

  function renderFrame(nowMs) {
    if (target) renderToContext(target.ctx, nowMs);
  }

  function loop(nowMs) {
    if (!isBackdropActive()) {
      rafId = null;
      return;
    }

    if (!lastTime) lastTime = nowMs;
    const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
    lastTime = nowMs;

    update(dt);
    renderFrame(nowMs);

    rafId = requestAnimationFrame(loop);
  }

  function startLoopIfVisible(forceRebuild = false) {
    if (!isBackdropActive()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      return;
    }

    const modeKey = getCurrentModeKey();
    const modeChanged = modeKey !== lastModeKey;
    lastModeKey = modeKey;

    const sizeChanged = resizeCanvas();
    console.log("[SkyCanvas]", currentSky, target ? 1 : 0, width, height);
    if (forceRebuild || modeChanged || sizeChanged || (particles.length === 0 && clouds.length === 0)) {
      rebuildScene();
    }

    renderFrame(performance.now());

    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function setSky(skyKind) {
    const next = PALETTES[skyKind] ? skyKind : "clearDay";
    const changed = next !== currentSky;
    currentSky = next;
    startLoopIfVisible(changed);
  }

    return {
      setSky,
      refresh() {
        startLoopIfVisible(true);
      }
    };
  }

  const faceSky = createSkyRenderer("face-weather-canvas", () => {
    const viewFace = document.getElementById("view-face");
    const weatherStage = document.getElementById("face-style-weather");
    return Boolean(
      viewFace &&
      viewFace.classList.contains("is-weather-face") &&
      !viewFace.classList.contains("is-sleep-red") &&
      !viewFace.classList.contains("is-sleep-idle") &&
      weatherStage &&
      !weatherStage.classList.contains("hidden")
    );
  });
  const appSky = createSkyRenderer("wx-sky-canvas", () => {
    const modal = document.getElementById("modal-weather");
    return Boolean(modal && modal.classList.contains("is-open"));
  });

  let requestedSky = "clearDay";

  function refreshRenderers() {
    setSky(requestedSky);
  }

  function refresh() {
    refreshRenderers();
    faceSky.refresh();
    appSky.refresh();
  }

  function observeVisibilityChanges() {
    const observer = new MutationObserver(refreshRenderers);
    [
      document.getElementById("modal-weather"),
      document.getElementById("view-face"),
      document.getElementById("face-style-weather")
    ].forEach((element) => {
      if (element) observer.observe(element, { attributes: true, attributeFilter: ["class"] });
    });
    refreshRenderers();
  }

  function setSky(skyKind) {
    requestedSky = PALETTES[skyKind] ? skyKind : "clearDay";
    const resolved = resolveSkyForHour(requestedSky);
    faceSky.setSky(resolved);
    appSky.setSky(resolved);
  }

  window.addEventListener("resize", refreshRenderers);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeVisibilityChanges, { once: true });
  } else {
    observeVisibilityChanges();
  }

  window.KronoSkyCanvas = {
    setSky,
    refresh
  };
})();