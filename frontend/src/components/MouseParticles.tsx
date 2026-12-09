import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  friction: number;
  isCharging?: boolean;
  isAmbient?: boolean;
  angle?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  strength: number;
}

interface ElectricArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

const COLORS = [
  '#64748b', // Soğuk Slate Gri
  '#94a3b8', // Açık Metalik Slate
  '#6366f1', // Slate İndigo
  '#818cf8', // Yumuşak Morumsu Lavanta
  '#8b5cf6', // Koyu Menekşe / Violet
  '#7c3aed'  // Derin Mor Slate
];

export default function MouseParticles({ darkMode }: { darkMode: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const arcsRef = useRef<ElectricArc[]>([]);
  const trailRef = useRef<TrailPoint[]>([]);

  const isMouseDownRef = useRef<boolean>(false);
  const mousePosRef = useRef<{ x: number; y: number }>({ x: -1000, y: -1000 });
  const chargeStartRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const hoveredRectRef = useRef<DOMRect | null>(null);
  const snapPhaseRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    lastScrollYRef.current = window.scrollY;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // 80 adet arka plan yıldızı / ortam parçacığı (Ambient Dust)
    const initAmbientParticles = () => {
      const ambient: Particle[] = [];
      for (let i = 0; i < 80; i++) {
        ambient.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * (window.innerHeight + 160) - 80,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          size: Math.random() * 2.1 + 0.9,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: darkMode ? Math.random() * 0.35 + 0.2 : Math.random() * 0.25 + 0.15,
          decay: 0,
          friction: 1,
          isAmbient: true,
        });
      }
      particlesRef.current = ambient;
    };
    initAmbientParticles();

    // Scroll olayı: Sayfa kaydırıldığında yıldızlar ve ızgara içerikle birlikte kayar
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const deltaY = currentScrollY - lastScrollYRef.current;
      lastScrollYRef.current = currentScrollY;

      const wrapHeight = canvas.height + 160;
      particlesRef.current.forEach((p) => {
        if (p.isAmbient) {
          p.y -= deltaY;
          if (p.y < -80) {
            p.y += wrapHeight;
            p.x = Math.random() * canvas.width;
          } else if (p.y > canvas.height + 80) {
            p.y -= wrapHeight;
            p.x = Math.random() * canvas.width;
          }
        }
      });

      // Kaydırma sırasında aktif hover çerçevesini güncelle
      if (mousePosRef.current.x > 0) {
        const el = document.elementFromPoint(mousePosRef.current.x, mousePosRef.current.y);
        const interactive = el?.closest('button, a, input, [data-magnetic]');
        hoveredRectRef.current = interactive ? interactive.getBoundingClientRect() : null;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Zikzaklı elektrik arkı / Tesla şimşeği çizici
    const drawLightning = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      alpha: number,
      color: string
    ) => {
      const segments = 6;
      const dx = (x2 - x1) / segments;
      const dy = (y2 - y1) / segments;
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const jitter = Math.min(dist * 0.22, 14);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = darkMode ? 10 : 4;
      ctx.shadowColor = '#818cf8';
      ctx.beginPath();
      ctx.moveTo(x1, y1);

      for (let i = 1; i < segments; i++) {
        const px = x1 + dx * i + (Math.random() - 0.5) * jitter;
        const py = y1 + dy * i + (Math.random() - 0.5) * jitter;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    // Dikdörtgen çevre boyunca nokta hesaplayıcı (6. Akıllı Telemetri İmleci için)
    const getPointOnRectPerimeter = (rect: DOMRect, t: number) => {
      const w = rect.width;
      const h = rect.height;
      const perimeter = 2 * (w + h);
      let d = ((t % 1) + 1) % 1 * perimeter;

      if (d < w) return { x: rect.left + d, y: rect.top };
      d -= w;
      if (d < h) return { x: rect.right, y: rect.top + d };
      d -= h;
      if (d < w) return { x: rect.right - d, y: rect.bottom };
      d -= w;
      return { x: rect.left, y: rect.bottom - d };
    };

    // 1. Mouse hareketi: Ribbon izi + UI Snap tespiti + hafif parçacık izi
    const handleMouseMove = (e: MouseEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };

      // 3. Akışkan Plazma Şeridi (Smooth Ribbon Trail) noktası ekle
      trailRef.current.push({ x: e.clientX, y: e.clientY, alpha: 1 });
      if (trailRef.current.length > 26) {
        trailRef.current.shift();
      }

      // 6. Akıllı Telemetri İmleci (Magnetic UI Snap): Buton/kart üzerinde mi kontrol et
      const targetEl = document.elementFromPoint(e.clientX, e.clientY);
      const interactiveEl = targetEl?.closest('button, a, input, [data-magnetic]');
      hoveredRectRef.current = interactiveEl ? interactiveEl.getBoundingClientRect() : null;

      // Eğer bir buton üzerinde değilse ve basılı tutmuyorsa hafif iz parçacığı bırak
      if (!isMouseDownRef.current && !hoveredRectRef.current) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1.1 + 0.3;
        particlesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 2.4 + 1.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: darkMode ? 0.75 : 0.5,
          decay: Math.random() * 0.018 + 0.014,
          friction: 0.97,
          isCharging: false,
        });
      }

      if (particlesRef.current.length > 320) {
        const idx = particlesRef.current.findIndex((p) => !p.isAmbient && !p.isCharging);
        if (idx !== -1) particlesRef.current.splice(idx, 1);
      }
    };

    // 2. Basılı tutma başlangıcı (Yavaş toplanma)
    const handleMouseDown = (e: MouseEvent) => {
      isMouseDownRef.current = true;
      mousePosRef.current = { x: e.clientX, y: e.clientY };
      chargeStartRef.current = Date.now();

      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        const spawnDist = Math.random() * 35 + 35;
        particlesRef.current.push({
          x: e.clientX + Math.cos(angle) * spawnDist,
          y: e.clientY + Math.sin(angle) * spawnDist,
          vx: 0,
          vy: 0,
          size: Math.random() * 2.8 + 1.5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 0.9,
          decay: 0.01,
          friction: 0.98,
          isCharging: true,
          angle,
          orbitRadius: Math.random() * 22 + 8,
          orbitSpeed: (Math.random() * 0.05 + 0.035) * (Math.random() > 0.5 ? 1 : -1),
        });
      }
    };

    // 3. Bırakma anı (Yavaş dağılma + uzağa uçuş + Izgara su dalgası + Tesla arkları)
    const handleMouseUp = (e: MouseEvent) => {
      if (!isMouseDownRef.current) return;
      isMouseDownRef.current = false;

      const holdDuration = Math.min(Date.now() - chargeStartRef.current, 3500);
      const chargeRatio = Math.max(holdDuration / 1000, 0.45);

      // Hem görsel halka hem de Manyetik Izgara üzerinde su dalgası tetikle
      ripplesRef.current.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: 90 + chargeRatio * 95,
        alpha: darkMode ? 0.75 : 0.5,
        color: '#818cf8',
        strength: 10 + chargeRatio * 8,
      });

      particlesRef.current.forEach((p) => {
        if (p.isCharging) {
          p.isCharging = false;
          const releaseAngle = (p.angle ?? Math.random() * Math.PI * 2) + (Math.random() - 0.5) * 0.45;
          const burstSpeed = (Math.random() * 3.8 + 2.0) * (0.65 + chargeRatio * 0.75);
          p.vx = Math.cos(releaseAngle) * burstSpeed;
          p.vy = Math.sin(releaseAngle) * burstSpeed;
          p.friction = 0.986;
          p.decay = Math.max(0.0055, 0.012 - chargeRatio * 0.002);
        }
      });

      const arcCount = Math.min(Math.floor(3 + chargeRatio * 2), 8);
      for (let i = 0; i < arcCount; i++) {
        const a = (Math.PI * 2 * i) / arcCount + Math.random() * 0.4;
        const len = 45 + chargeRatio * 35;
        arcsRef.current.push({
          x1: e.clientX,
          y1: e.clientY,
          x2: e.clientX + Math.cos(a) * len,
          y2: e.clientY + Math.sin(a) * len,
          alpha: 0.9,
          color: '#a78bfa',
        });
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    let animationFrameId: number;
    const render = () => {
      frameCountRef.current += 1;
      snapPhaseRef.current += 0.006;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // =====================================================================
      // EFEKT 2: MANYETİK NOKTA IZGARASI (Scroll uyumlu + İtme + Su Dalgası)
      // =====================================================================
      const gridSpacing = 48;
      const offsetY = -(window.scrollY % gridSpacing);
      const mx = mousePosRef.current.x;
      const my = mousePosRef.current.y;

      for (let gx = gridSpacing / 2; gx < canvas.width; gx += gridSpacing) {
        for (let gy = offsetY; gy < canvas.height + gridSpacing; gy += gridSpacing) {
          let drawX = gx;
          let drawY = gy;
          let dotAlpha = darkMode ? 0.14 : 0.1;
          let dotRadius = 1.1;
          let dotColor = '#64748b';

          // Mouse yakınlık etkisi (manyetik kaçış ve menekşe renk geçişi)
          const dx = gx - mx;
          const dy = gy - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 0.1) {
            const force = (1 - dist / 130);
            drawX += (dx / dist) * force * 9;
            drawY += (dy / dist) * force * 9;
            dotAlpha = darkMode ? 0.14 + force * 0.45 : 0.1 + force * 0.35;
            dotRadius = 1.1 + force * 1.1;
            dotColor = '#8b5cf6';
          }

          // Tıklama su dalgası titreşimi
          for (let rIdx = 0; rIdx < ripplesRef.current.length; rIdx++) {
            const r = ripplesRef.current[rIdx];
            const rdx = gx - r.x;
            const rdy = gy - r.y;
            const rDist = Math.hypot(rdx, rdy);
            const band = Math.abs(rDist - r.radius);
            if (band < 28 && rDist > 0.1) {
              const wave = (1 - band / 28) * r.alpha;
              drawX += (rdx / rDist) * wave * r.strength;
              drawY += (rdy / rDist) * wave * r.strength;
              dotAlpha = Math.min(0.85, dotAlpha + wave * 0.5);
              dotColor = '#818cf8';
            }
          }

          ctx.save();
          ctx.globalAlpha = dotAlpha;
          ctx.fillStyle = dotColor;
          ctx.beginPath();
          ctx.arc(drawX, drawY, dotRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // =====================================================================
      // EFEKT 6: AKILLI TELEMETRİ İMLECİ (Buton/Kart Kenar Aydınlatma)
      // =====================================================================
      if (hoveredRectRef.current) {
        const rect = hoveredRectRef.current;
        ctx.save();
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = darkMode ? 0.35 : 0.25;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#6366f1';
        ctx.strokeRect(rect.left - 2, rect.top - 2, rect.width + 4, rect.height + 4);

        // Çerçeve boyunca akan 4 parlak enerji noktası
        for (let k = 0; k < 4; k++) {
          const pt = getPointOnRectPerimeter(rect, snapPhaseRef.current + k * 0.25);
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = k % 2 === 0 ? '#818cf8' : '#a855f7';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // =====================================================================
      // EFEKT 3: AKIŞKAN PLAZMA ŞERİDİ (Smooth Ribbon Trail)
      // =====================================================================
      if (trailRef.current.length > 2) {
        for (let i = 1; i < trailRef.current.length; i++) {
          const prev = trailRef.current[i - 1];
          const curr = trailRef.current[i];
          const ratio = i / trailRef.current.length;

          ctx.save();
          ctx.globalAlpha = ratio * curr.alpha * (darkMode ? 0.45 : 0.3);
          ctx.strokeStyle = ratio > 0.6 ? '#818cf8' : '#6366f1';
          ctx.lineWidth = ratio * 4.5;
          ctx.lineCap = 'round';
          ctx.shadowBlur = darkMode ? 10 : 4;
          ctx.shadowColor = '#8b5cf6';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
          ctx.restore();
        }
      }
      // Şerit kuyruğunu yavaşça sönümlendir
      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].alpha -= 0.045;
        if (trailRef.current[i].alpha <= 0.02) {
          trailRef.current.splice(i, 1);
        }
      }

      // =====================================================================
      // BASILI TUTMA (YAVAŞ TOPLANMA + TESLA ARKLARI)
      // =====================================================================
      if (isMouseDownRef.current) {
        const chargingParticles = particlesRef.current.filter((p) => p.isCharging);
        if (chargingParticles.length < 85 && frameCountRef.current % 3 === 0) {
          const angle = Math.random() * Math.PI * 2;
          const spawnDist = Math.random() * 55 + 45;
          particlesRef.current.push({
            x: mx + Math.cos(angle) * spawnDist,
            y: my + Math.sin(angle) * spawnDist,
            vx: 0,
            vy: 0,
            size: Math.random() * 3 + 1.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            alpha: 0.9,
            decay: 0.01,
            friction: 0.98,
            isCharging: true,
            angle,
            orbitRadius: Math.random() * 24 + 6,
            orbitSpeed: (Math.random() * 0.055 + 0.03) * (Math.random() > 0.5 ? 1 : -1),
          });
        }

        // 4. Tesla Elektrik Arkları
        if (chargingParticles.length > 4 && frameCountRef.current % 5 === 0) {
          const pA = chargingParticles[Math.floor(Math.random() * chargingParticles.length)];
          const pB = chargingParticles[Math.floor(Math.random() * chargingParticles.length)];
          if (pA && pB && pA !== pB) {
            arcsRef.current.push({
              x1: pA.x,
              y1: pA.y,
              x2: pB.x,
              y2: pB.y,
              alpha: 0.75,
              color: '#818cf8',
            });
          }
        }

        const holdSec = Math.min((Date.now() - chargeStartRef.current) / 1000, 3.5);
        const pulseRadius = 12 + holdSec * 7;
        ctx.save();
        ctx.globalAlpha = darkMode ? 0.3 : 0.2;
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(mx, my, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // =====================================================================
      // EFEKT 1: NEURAL MESH / TAKIMYILDIZ BAĞLANTILARI
      // =====================================================================
      const activeList = particlesRef.current;
      for (let i = 0; i < activeList.length; i++) {
        const p1 = activeList[i];
        if (p1.alpha < 0.12) continue;

        const dxM = p1.x - mx;
        const dyM = p1.y - my;
        if (Math.abs(dxM) < 125 && Math.abs(dyM) < 125) {
          const distMouse = Math.hypot(dxM, dyM);
          if (distMouse < 125) {
            ctx.save();
            ctx.globalAlpha = (1 - distMouse / 125) * (darkMode ? 0.3 : 0.2);
            ctx.strokeStyle = '#818cf8';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(mx, my);
            ctx.stroke();
            ctx.restore();
          }
        }

        for (let j = i + 1; j < activeList.length; j++) {
          const p2 = activeList[j];
          if (p2.alpha < 0.12) continue;
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;

          const dist = Math.hypot(dx, dy);
          if (dist < 90) {
            ctx.save();
            ctx.globalAlpha = (1 - dist / 90) * (darkMode ? 0.22 : 0.14);
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Elektrik Arklarını Çiz
      for (let i = arcsRef.current.length - 1; i >= 0; i--) {
        const arc = arcsRef.current[i];
        drawLightning(arc.x1, arc.y1, arc.x2, arc.y2, arc.alpha, arc.color);
        arc.alpha -= 0.08;
        if (arc.alpha <= 0.05) {
          arcsRef.current.splice(i, 1);
        }
      }

      // Şok Halkalarını Çiz
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += (r.maxRadius - r.radius) * 0.08;
        r.alpha -= 0.016;

        if (r.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 1.4;
        ctx.shadowBlur = darkMode ? 12 : 4;
        ctx.shadowColor = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // =====================================================================
      // EFEKT 5: YERÇEKİMİ KUYUSU & PARÇACIK GÜNCELLEMESİ
      // =====================================================================
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];

        if (p.isAmbient) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.hypot(dx, dy);

          // Yerçekimi kuyusu girdabı
          if (dist < 175 && dist > 5) {
            const pull = isMouseDownRef.current ? 0.04 : 0.014;
            p.vx += (dx / dist) * pull - (dy / dist) * (pull * 0.65);
            p.vy += (dy / dist) * pull + (dx / dist) * (pull * 0.65);
          }

          p.vx *= 0.985;
          p.vy *= 0.985;
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = canvas.width;
          if (p.x > canvas.width) p.x = 0;
          if (p.y < -80) p.y = canvas.height + 80;
          if (p.y > canvas.height + 80) p.y = -80;
        } else if (p.isCharging) {
          p.angle = (p.angle ?? 0) + (p.orbitSpeed ?? 0.04);
          const targetX = mx + Math.cos(p.angle) * (p.orbitRadius ?? 14);
          const targetY = my + Math.sin(p.angle) * (p.orbitRadius ?? 14);
          p.x += (targetX - p.x) * 0.065;
          p.y += (targetY - p.y) * 0.065;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= p.friction;
          p.vy *= p.friction;
          p.alpha -= p.decay;
          p.size *= 0.992;

          if (p.alpha <= 0.02 || p.size <= 0.35) {
            particlesRef.current.splice(i, 1);
            continue;
          }
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = darkMode ? 12 : 5;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [darkMode]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
}