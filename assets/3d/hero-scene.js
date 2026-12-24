/**
 * REVERA METABOLIC HEALTH — Stylish 3D Hero Motion Sculpture
 * White-studio lighting with Deep Navy Teal (#091F26), Ocean Teal (#1D738B),
 * Pale Blue (#D0E6EF), and Coral Red (#D33B52) accents.
 * Includes spring-damped pointer inertia, scroll-linked 3D rotation,
 * mobile simplification, reduced-motion guard, and Canvas 2D fallback.
 */
(function () {
  'use strict';

  function initHero3D() {
    const canvas = document.getElementById('hero-3d-canvas');
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof window.THREE === 'undefined') {
      initFallbackParticles(canvas, prefersReducedMotion);
      return;
    }

    let renderer;
    try {
      renderer = new window.THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (e) {
      initFallbackParticles(canvas, prefersReducedMotion);
      return;
    }

    const THREE = window.THREE;
    const isMobile = window.innerWidth < 768;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      42,
      canvas.clientWidth / Math.max(canvas.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0, isMobile ? 11.2 : 9.0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

    // Bright studio lighting tailored for a white background
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd0e6ef, 1.4);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const tealFill = new THREE.PointLight(0x1d738b, 2.6, 26);
    tealFill.position.set(-4, -3, 6);
    scene.add(tealFill);

    const coralRim = new THREE.PointLight(0xd33b52, 1.4, 20);
    coralRim.position.set(4, -4, 4);
    scene.add(coralRim);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(isMobile ? 0 : 2.15, 0.05, -0.5);
    scene.add(rootGroup);

    // 1. Primary Sculptural Metabolic Torus-Knot (Ocean Teal glossy glass)
    const knotGeo = new THREE.TorusKnotGeometry(
      isMobile ? 1.3 : 1.62,
      0.32,
      isMobile ? 72 : 140,
      isMobile ? 14 : 24,
      2,
      3
    );
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d738b,
      roughness: 0.16,
      metalness: 0.14,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    rootGroup.add(knotMesh);

    // 2. Three Tilted Gyroscopic Orbital Rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(isMobile ? 2.1 : 2.55, 0.025, 16, 120),
      new THREE.MeshBasicMaterial({ color: 0x091f26, transparent: true, opacity: 0.24 })
    );
    ring1.rotation.set(Math.PI / 3, 0.35, 0);
    rootGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(isMobile ? 2.4 : 2.9, 0.032, 16, 120),
      new THREE.MeshBasicMaterial({ color: 0x1d738b, transparent: true, opacity: 0.35 })
    );
    ring2.rotation.set(-Math.PI / 4, -0.5, 0.4);
    rootGroup.add(ring2);

    const ring3 = new THREE.Mesh(
      new THREE.TorusGeometry(isMobile ? 1.85 : 2.2, 0.018, 12, 100),
      new THREE.MeshBasicMaterial({ color: 0xd33b52, transparent: true, opacity: 0.42 })
    );
    ring3.rotation.set(0.6, Math.PI / 3, 0);
    rootGroup.add(ring3);

    // 3. Outer Geometric Molecular Cage
    const cageGeo = new THREE.IcosahedronGeometry(isMobile ? 2.5 : 3.05, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x1d738b,
      wireframe: true,
      transparent: true,
      opacity: 0.09
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    // 4. Orbiting Organic & Cellular Spheres
    const orbs = [];
    const sphereDefs = [
      { r: 0.38, pos: [-2.2, 1.55, 0.9], color: 0x091f26, opacity: 0.9, speed: 1.0 },
      { r: 0.28, pos: [2.35, -1.2, 1.1], color: 0x1d738b, opacity: 0.92, speed: 1.25 },
      { r: 0.19, pos: [-1.45, -1.85, 1.35], color: 0xd33b52, opacity: 0.95, speed: 1.45 },
      { r: 0.44, pos: [1.65, 1.95, -0.55], color: 0xd0e6ef, opacity: 0.9, speed: 0.85 },
      { r: 0.22, pos: [0.35, -2.25, 0.6], color: 0x1d738b, opacity: 0.85, speed: 1.15 }
    ];

    (isMobile ? sphereDefs.slice(0, 3) : sphereDefs).forEach((def, idx) => {
      const geo = new THREE.SphereGeometry(def.r, 32, 32);
      const mat = new THREE.MeshPhysicalMaterial({
        color: def.color,
        roughness: 0.12,
        metalness: 0.08,
        transparent: true,
        opacity: def.opacity,
        clearcoat: 1.0
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
      mesh.userData = {
        baseX: def.pos[0],
        baseY: def.pos[1],
        baseZ: def.pos[2],
        phase: idx * 1.35,
        speed: def.speed
      };
      rootGroup.add(mesh);
      orbs.push(mesh);
    });

    // 5. Constellation Particles on White Canvas
    const particleCount = isMobile ? 42 : 95;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x1d738b),
      new THREE.Color(0x091f26),
      new THREE.Color(0xd33b52)
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7;
      const c = palette[i % 11 === 0 ? 2 : i % 3 === 0 ? 1 : 0];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.065 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.55
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let scrollFactor = 0;

    if (!prefersReducedMotion) {
      window.addEventListener('pointermove', (e) => {
        targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });

      window.addEventListener('scroll', () => {
        scrollFactor = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.6);
      }, { passive: true });
    }

    function handleResize() {
      const w = canvas.clientWidth;
      const h = Math.max(canvas.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = null;

    function renderFrame() {
      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        currentX += (targetX - currentX) * 0.055;
        currentY += (targetY - currentY) * 0.055;

        // Smooth breathing scale & multi-axis sculptural motion
        const breath = 1 + Math.sin(t * 0.85) * 0.03;
        knotMesh.scale.setScalar(breath);
        knotMesh.rotation.x = t * 0.18 + scrollFactor * 1.4 + currentY * 0.25;
        knotMesh.rotation.y = t * 0.26 + currentX * 0.42;
        knotMesh.rotation.z = Math.sin(t * 0.35) * 0.18;

        ring1.rotation.z = t * 0.32;
        ring1.rotation.x = Math.PI / 3 + Math.sin(t * 0.4) * 0.18;

        ring2.rotation.y = -t * 0.28 + scrollFactor * 0.6;
        ring2.rotation.z = -t * 0.14;

        ring3.rotation.x = 0.6 + t * 0.38;
        ring3.rotation.y = Math.PI / 3 - t * 0.22;

        cageMesh.rotation.y = -t * 0.09;
        cageMesh.rotation.z = t * 0.06;

        rootGroup.position.y = 0.05 - scrollFactor * 0.85;
        rootGroup.rotation.x = currentY * 0.18;
        rootGroup.rotation.y = currentX * 0.22;

        orbs.forEach((orb) => {
          const d = orb.userData;
          orb.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.24;
          orb.position.x = d.baseX + Math.cos(t * 0.6 + d.phase) * 0.12;
        });

        particles.rotation.y = t * 0.03 + currentX * 0.06;
        particles.rotation.x = currentY * 0.04;
      }

      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (!rafId) rafId = window.requestAnimationFrame(renderFrame);
          } else if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      }, { threshold: 0.05 });
      observer.observe(canvas);
    }
  }

  function initFallbackParticles(canvas, reducedMotion) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const dots = Array.from({ length: 42 }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      color: idx % 9 === 0 ? 'rgba(211, 59, 82, 0.42)' : 'rgba(29, 115, 139, 0.35)'
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach((d) => {
        if (!reducedMotion) {
          d.x = (d.x + d.vx + canvas.width) % canvas.width;
          d.y = (d.y + d.vy + canvas.height) % canvas.height;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
      });
      if (!reducedMotion) window.requestAnimationFrame(draw);
    }
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHero3D);
  } else {
    initHero3D();
  }
})();
