/**
 * VERIDIAN SQUARE — Phase 2 Photorealistic Spatial Engine (Three.js r160 UMD)
 * --------------------------------------------------------------------------
 * - ACESFilmicToneMapping + 2048x2048 PCFSoftShadowMap + Hemisphere bounce
 * - Procedural PBR CanvasTextures (Glass Mullions, Travertine Roughness, Paving)
 * - Night Mode (>= 50): 3-Shell Depth-Calibrated 3D Starfield (THREE.Points) +
 *   120 Golden Boulevard Micro-Motes with zoom-proportional anti-aliased sprites
 * - Daylight Mode (< 55/60): 3 InstancedMesh draw calls for 16 Soaring Birds,
 *   14 Opposite-Lane Highway Vehicles (with night headlights/taillights), and
 *   26 Strolling Architectural Scale Pedestrians.
 */
(function (global) {
  'use strict';

  var SPATIAL_CONFIG = {
    MODEL_GLB_PATH: null,
    CAMERA_SCRUB_SPEED: 1.2,
    STAR_COUNT_DESKTOP: 1400,
    STAR_COUNT_MOBILE: 400,
    MOTE_COUNT: 120,
    BIRD_COUNT: 16,
    CAR_COUNT: 14,
    PEDESTRIAN_COUNT: 26,
    TRAFFIC_SPEED_MULTIPLIER: 1.0
  };

  function createSpatialEngine(opts) {
    var showcaseEl = opts.showcaseEl;
    var stageEl = opts.stageEl;
    var posterEl = opts.posterEl;
    var mobileParallaxRig = opts.mobileParallaxRig;
    var webglCanvas = opts.webglCanvas;
    var fallbackCanvas = opts.fallbackCanvas;
    var callouts = opts.callouts;
    var onEngineModeReady = opts.onEngineModeReady;

    var THREE = global.THREE;
    var prefersReducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isCompactViewport = global.innerWidth < 1024;
    var canWebGL = !!THREE && !prefersReducedMotion && supportsWebGL();

    var state = {
      mode: canWebGL ? 'webgl-3d' : 'fallback-25d',
      scrollProgress: 0,
      sunProgress: 85, // 0 = Bright Morning Sun, 100 = Deep Illuminated Night
      activeZone: 'ground',
      isVisible: true,
      rafId: null,
      userYawOffset: 0,
      userPitchOffset: 0,
      mouseNormX: 0,
      mouseNormY: 0,
      smoothMouseX: 0,
      smoothMouseY: 0,
      smoothScrollP: 0,
      curYaw: 0,
      curPitch: 0,
      startTime: performance.now()
    };

    var cleanupFns = [];
    var loopTick = function () {};
    var renderer, scene, camera, sunLight, hemiLight, ambientLight, lobbyGlowLight;
    var complexGroup = null;
    var floorHighlightRings = {};
    var windowGlassMaterials = { retail: null, podium: null, medical: null, corporate: null };
    var colonnadeLights = [];
    var plazaUplights = [];
    var posCurve = null;
    var lookCurve = null;
    var fallbackCtx = null;

    // 3D Particle Systems
    var starMaterial = null;
    var moteMaterial = null;

    // 3 InstancedMesh Living Campus Systems
    var birdsInstanced = null;
    var birdMeta = [];
    var carsInstanced = null;
    var carMaterial = null;
    var carMeta = [];
    var pedsInstanced = null;
    var pedMeta = [];

    // Reusable matrix dummy (zero GC allocation per frame)
    var dummy = THREE ? new THREE.Object3D() : null;

    var calloutAnchors = THREE
      ? {
          retail: new THREE.Vector3(3.8, 5.2, 6.8),
          parking: new THREE.Vector3(-4.2, 3.6, 9.6)
        }
      : null;

    if (state.mode === 'webgl-3d') {
      var ok = initThreeEngine();
      if (!ok) {
        state.mode = 'fallback-25d';
        initFallbackEngine();
      }
    } else {
      initFallbackEngine();
    }

    if (onEngineModeReady) onEngineModeReady(state.mode);

    // Pause RAF automatically when Hero scrolls off-screen
    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          state.isVisible = entries[i].isIntersecting;
        }
        if (state.isVisible && !prefersReducedMotion) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(showcaseEl);
    cleanupFns.push(function () {
      observer.disconnect();
    });

    function setScrollProgress(p) {
      state.scrollProgress = Math.max(0, Math.min(1, p));
      if (state.mode === 'webgl-3d') {
        updateSolarRig();
        updateCalloutVisibility();
      } else {
        updateMobilePerspectivePushIn();
        updateCalloutVisibility();
        if (prefersReducedMotion) renderFallbackFrame();
      }
    }

    var mobileBlurScrim = document.getElementById('hero-mobile-blur-scrim');

    function syncMobileBlurScrim(val) {
      if (!mobileBlurScrim) return;
      if (val < 50) {
        mobileBlurScrim.style.background =
          'radial-gradient(circle at 50% 38%, rgba(247, 245, 240, 0.74) 0%, rgba(239, 236, 230, 0.90) 100%)';
      } else {
        mobileBlurScrim.style.background =
          'radial-gradient(circle at 50% 38%, rgba(11, 13, 18, 0.68) 0%, rgba(11, 13, 18, 0.86) 100%)';
      }
    }

    function setSunProgress(val) {
      state.sunProgress = Math.max(0, Math.min(100, val));
      syncMobileBlurScrim(state.sunProgress);
      if (state.mode === 'webgl-3d') {
        updateSolarRig();
      } else {
        renderFallbackFrame();
      }
    }

    function focusZone(zoneId) {
      state.activeZone = zoneId || 'ground';
      if (state.mode === 'webgl-3d') {
        updateFloorHighlights();
      } else {
        renderFallbackFrame();
      }
    }

    function resetCamera() {
      state.userYawOffset = 0;
      state.userPitchOffset = 0;
      if (state.mode === 'fallback-25d') {
        updateMobilePerspectivePushIn();
        renderFallbackFrame();
      }
    }

    function startLoop() {
      if (state.rafId !== null || prefersReducedMotion) return;
      var tick = function () {
        if (!state.isVisible) {
          state.rafId = null;
          return;
        }
        loopTick();
        state.rafId = requestAnimationFrame(tick);
      };
      state.rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    // =========================================================================
    // TIER 1: PHOTOREALISTIC THREE.JS ENGINE + 3D PARTICLES + INSTANCED LIFE
    // =========================================================================
    function initThreeEngine() {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: webglCanvas,
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false
        });
      } catch (err) {
        return false;
      }

      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      renderer.setSize(stageEl.clientWidth, Math.max(stageEl.clientHeight, 1), false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#090B10');
      scene.fog = new THREE.FogExp2('#090B10', 0.0052);

      camera = new THREE.PerspectiveCamera(
        40,
        stageEl.clientWidth / Math.max(stageEl.clientHeight, 1),
        0.5,
        360
      );

      // Continuous Scroll Camera Path: Horizon-Balanced Aerial -> 45deg Sweep -> Closer Facade -> Canopy Dolly
      posCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-14, 15.5, 42),
          new THREE.Vector3(20, 12.5, 28),
          new THREE.Vector3(10.0, 7.5, 20.5),
          new THREE.Vector3(7.8, 5.2, 15.5)
        ],
        false,
        'centripetal',
        0.5
      );

      lookCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-1.8, 8.8, 1.5),
          new THREE.Vector3(1.2, 6.2, 1.2),
          new THREE.Vector3(3.2, 4.6, 1.6),
          new THREE.Vector3(3.6, 3.4, 2.2)
        ],
        false,
        'centripetal',
        0.5
      );

      // Lighting Rig: Directional Shadow Sun + Limestone Hemisphere Bounce + Colonnade Accents
      ambientLight = new THREE.AmbientLight('#a0aec4', 0.48);
      scene.add(ambientLight);

      hemiLight = new THREE.HemisphereLight('#d4e3fa', '#332c24', 0.55);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight('#FFF5E4', 2.4);
      sunLight.position.set(28, 42, 24);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 115;
      sunLight.shadow.camera.left = -28;
      sunLight.shadow.camera.right = 28;
      sunLight.shadow.camera.top = 30;
      sunLight.shadow.camera.bottom = -26;
      sunLight.shadow.bias = -0.0004;
      scene.add(sunLight);

      lobbyGlowLight = new THREE.PointLight('#ffbe6b', 2.4, 22, 1.5);
      lobbyGlowLight.position.set(7.4, 2.5, 4.5);
      scene.add(lobbyGlowLight);

      var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;

      buildCampusAndHighway(maxAniso);
      buildProcedural8StoryComplex(maxAniso);
      buildDepthCalibratedStarfieldAndMotes();
      buildLivingCampusInstancedMeshes(maxAniso);

      updateSolarRig();
      updateFloorHighlights();

      // Pointer Parallax & Orbit Drag
      var isDragging = false;
      var prevX = 0;
      var prevY = 0;

      var onPointerDown = function (e) {
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
      };

      var onPointerMove = function (e) {
        var rect = stageEl.getBoundingClientRect();
        state.mouseNormX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        state.mouseNormY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;

        if (!isDragging) return;
        var dx = e.clientX - prevX;
        var dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;

        state.userYawOffset = Math.max(-0.55, Math.min(0.55, state.userYawOffset - dx * 0.0038));
        state.userPitchOffset = Math.max(-0.2, Math.min(0.26, state.userPitchOffset + dy * 0.0028));
      };

      var onPointerUp = function () {
        isDragging = false;
      };

      var onResize = function () {
        if (!renderer || !camera) return;
        var w = stageEl.clientWidth;
        var h = Math.max(stageEl.clientHeight, 1);
        renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      webglCanvas.addEventListener('pointerdown', onPointerDown);
      global.addEventListener('pointermove', onPointerMove);
      global.addEventListener('pointerup', onPointerUp);
      global.addEventListener('resize', onResize);

      cleanupFns.push(function () {
        webglCanvas.removeEventListener('pointerdown', onPointerDown);
        global.removeEventListener('pointermove', onPointerMove);
        global.removeEventListener('pointerup', onPointerUp);
        global.removeEventListener('resize', onResize);
        if (renderer) renderer.dispose();
      });

      var tmpPos = new THREE.Vector3();
      var tmpLook = new THREE.Vector3();
      var offsetVec = new THREE.Vector3();
      var yAxis = new THREE.Vector3(0, 1, 0);
      var lastFrameTime = performance.now();

      loopTick = function () {
        var now = performance.now();
        var dt = Math.min(0.05, (now - lastFrameTime) * 0.001);
        lastFrameTime = now;
        var elapsed = (now - state.startTime) * 0.001;

        state.smoothScrollP += (state.scrollProgress - state.smoothScrollP) * 0.1;
        state.curYaw += (state.userYawOffset - state.curYaw) * 0.08;
        state.curPitch += (state.userPitchOffset - state.curPitch) * 0.08;
        state.smoothMouseX += (state.mouseNormX - state.smoothMouseX) * 0.05;
        state.smoothMouseY += (state.mouseNormY - state.smoothMouseY) * 0.05;

        var u = mapScrollToCurveT(state.smoothScrollP);
        posCurve.getPointAt(u, tmpPos);
        lookCurve.getPointAt(u, tmpLook);

        var liveOrbitYaw = Math.sin(elapsed * 0.35) * 0.075 + state.smoothMouseX * 0.065;
        var livePitchShift = Math.cos(elapsed * 0.28) * 0.45 - state.smoothMouseY * 0.9;

        offsetVec.copy(tmpPos).sub(tmpLook);
        offsetVec.applyAxisAngle(yAxis, state.curYaw + liveOrbitYaw);
        offsetVec.y = Math.max(2.6, offsetVec.y + state.curPitch * 10 + livePitchShift);
        camera.position.copy(tmpLook).add(offsetVec);
        camera.lookAt(tmpLook);

        // Zoom-Proportional Particle Precision
        var zoomFactor = THREE.MathUtils.clamp(camera.position.length() / 45, 0.45, 1.35);
        if (starMaterial) {
          starMaterial.uniforms.uTime.value = elapsed;
          starMaterial.uniforms.uZoomFactor.value = zoomFactor;
        }
        if (moteMaterial) {
          moteMaterial.uniforms.uTime.value = elapsed;
          moteMaterial.uniforms.uZoomFactor.value = zoomFactor;
        }

        // Update Living Campus Activity (Instanced Birds, Highway Traffic, Plaza Pedestrians)
        updateLivingCampus(elapsed, dt);

        renderer.render(scene, camera);
        projectCalloutPins();
      };

      loopTick();
      webglCanvas.classList.add('is-ready');
      if (posterEl) posterEl.classList.add('is-hidden');

      if (!prefersReducedMotion) startLoop();
      return true;
    }

    function mapScrollToCurveT(p) {
      if (p <= 0.35) return (p / 0.35) * 0.333;
      if (p <= 0.70) return 0.333 + ((p - 0.35) / 0.35) * 0.333;
      return 0.666 + ((p - 0.70) / 0.30) * 0.334;
    }

    function projectCalloutPins() {
      if (!callouts || !camera || !calloutAnchors) return;
      var w = stageEl.clientWidth;
      var h = Math.max(stageEl.clientHeight, 1);

      var list = [
        { el: callouts.retail, anchor: calloutAnchors.retail },
        { el: callouts.parking, anchor: calloutAnchors.parking }
      ];

      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (!item.el) continue;
        var v = item.anchor.clone().project(camera);
        if (v.z > 1) {
          item.el.style.opacity = '0';
          continue;
        }
        var px = Math.max(w * 0.44, Math.min(w - 270, (v.x * 0.5 + 0.5) * w));
        var py = Math.max(96, Math.min(h - 240, (-v.y * 0.5 + 0.5) * h));
        item.el.style.transform = 'translate3d(' + px.toFixed(1) + 'px, ' + py.toFixed(1) + 'px, 0)';
      }
    }

    function updateCalloutVisibility() {
      if (!callouts) return;
      var showSweep = state.scrollProgress >= 0.18 && state.scrollProgress <= 0.68;
      if (callouts.retail) callouts.retail.classList.toggle('is-visible', showSweep);
      if (callouts.parking) callouts.parking.classList.toggle('is-visible', showSweep);
    }

    // =========================================================================
    // PROCEDURAL PBR TEXTURES
    // =========================================================================
    function createPlazaPavingTextures(maxAniso) {
      var c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      var ctx = c.getContext('2d');

      var rc = document.createElement('canvas');
      rc.width = 512;
      rc.height = 512;
      var rctx = rc.getContext('2d');

      ctx.fillStyle = '#2c313b';
      ctx.fillRect(0, 0, 512, 512);
      rctx.fillStyle = '#b8b8b8';
      rctx.fillRect(0, 0, 512, 512);

      var step = 64;
      for (var y = 0; y < 512; y += step) {
        for (var x = 0; x < 512; x += step) {
          var shade = ((x / step + y / step) % 2 === 0) ? 'rgba(255,250,240,0.04)' : 'rgba(0,0,0,0.06)';
          ctx.fillStyle = shade;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
          ctx.strokeStyle = 'rgba(198,168,124,0.18)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, step, step);
        }
      }

      var map = new THREE.CanvasTexture(c);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(6, 5);
      map.anisotropy = maxAniso;
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

      var roughnessMap = new THREE.CanvasTexture(rc);
      roughnessMap.wrapS = THREE.RepeatWrapping;
      roughnessMap.wrapT = THREE.RepeatWrapping;
      roughnessMap.repeat.set(6, 5);
      roughnessMap.anisotropy = maxAniso;

      return { map: map, roughnessMap: roughnessMap };
    }

    function createHighwayTexture(maxAniso) {
      var c = document.createElement('canvas');
      c.width = 1024;
      c.height = 256;
      var ctx = c.getContext('2d');

      // Dark asphalt roadway
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(0, 0, 1024, 256);

      // Shoulder border hairlines
      ctx.fillStyle = 'rgba(198, 168, 124, 0.55)';
      ctx.fillRect(0, 8, 1024, 3);
      ctx.fillRect(0, 245, 1024, 3);

      // Center median divider strip
      ctx.fillStyle = '#2d4031';
      ctx.fillRect(0, 118, 1024, 20);
      ctx.fillStyle = 'rgba(198, 168, 124, 0.72)';
      ctx.fillRect(0, 116, 1024, 2);
      ctx.fillRect(0, 138, 1024, 2);

      // Dashed crisp lane markings inside each dual carriageway
      ctx.fillStyle = 'rgba(247, 245, 240, 0.62)';
      for (var x = 12; x < 1024; x += 64) {
        ctx.fillRect(x, 62, 32, 3);
        ctx.fillRect(x, 191, 32, 3);
      }

      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(8, 1);
      tex.anisotropy = maxAniso;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createTravertinePBRTextures(maxAniso) {
      var c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      var ctx = c.getContext('2d');

      var rc = document.createElement('canvas');
      rc.width = 512;
      rc.height = 512;
      var rctx = rc.getContext('2d');

      ctx.fillStyle = '#dfd2be';
      ctx.fillRect(0, 0, 512, 512);
      rctx.fillStyle = '#a0a0a0';
      rctx.fillRect(0, 0, 512, 512);

      for (var y = 0; y < 512; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? 'rgba(128, 108, 82, 0.14)' : 'rgba(255, 252, 244, 0.11)';
        ctx.fillRect(0, y, 512, 30);
        ctx.fillStyle = 'rgba(72, 62, 48, 0.24)';
        ctx.fillRect(0, y + 30, 512, 2);

        // Subtle stone grain roughness variation
        rctx.fillStyle = y % 64 === 0 ? '#969696' : '#aeaeae';
        rctx.fillRect(0, y, 512, 30);
        rctx.fillStyle = '#d4d4d4';
        rctx.fillRect(0, y + 30, 512, 2);
      }

      var map = new THREE.CanvasTexture(c);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.anisotropy = maxAniso;
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

      var roughnessMap = new THREE.CanvasTexture(rc);
      roughnessMap.wrapS = THREE.RepeatWrapping;
      roughnessMap.wrapT = THREE.RepeatWrapping;
      roughnessMap.anisotropy = maxAniso;

      return { map: map, roughnessMap: roughnessMap };
    }

    function createGlassCurtainTextures(warmHex, intensityMul, maxAniso) {
      var colorCanvas = document.createElement('canvas');
      colorCanvas.width = 512;
      colorCanvas.height = 256;
      var cctx = colorCanvas.getContext('2d');

      var emitCanvas = document.createElement('canvas');
      emitCanvas.width = 512;
      emitCanvas.height = 256;
      var ectx = emitCanvas.getContext('2d');

      cctx.fillStyle = '#182430';
      cctx.fillRect(0, 0, 512, 256);

      ectx.fillStyle = '#000000';
      ectx.fillRect(0, 0, 512, 256);

      var bays = 8;
      var bayW = 512 / bays;
      for (var i = 0; i < bays; i++) {
        var bx = i * bayW;
        var lit = (i * 7 + Math.round(intensityMul * 10)) % 3 !== 0;

        var g = cctx.createLinearGradient(0, 14, 0, 242);
        g.addColorStop(0, lit ? '#4b647e' : '#213040');
        g.addColorStop(0.55, lit ? '#2d3f54' : '#17212c');
        g.addColorStop(1, '#121922');
        cctx.fillStyle = g;
        cctx.fillRect(bx + 5, 14, bayW - 10, 228);

        if (lit) {
          var eg = ectx.createLinearGradient(0, 18, 0, 238);
          eg.addColorStop(0, warmHex);
          eg.addColorStop(0.38, warmHex);
          eg.addColorStop(1, '#331d0b');
          ectx.fillStyle = eg;
          ectx.globalAlpha = 0.92 * intensityMul;
          ectx.fillRect(bx + 7, 18, bayW - 14, 218);
          ectx.globalAlpha = 1.0;

          ectx.fillStyle = '#fff5e0';
          ectx.fillRect(bx + 12, 28, bayW - 24, 9);
        }

        // Crisp dark bronze mullion grid
        cctx.fillStyle = '#101318';
        cctx.fillRect(bx, 0, 5, 256);
        cctx.fillRect(bx + bayW - 5, 0, 5, 256);
        cctx.fillStyle = 'rgba(198,168,124,0.22)';
        cctx.fillRect(bx + bayW / 2 - 1, 14, 2, 228);
      }

      cctx.fillStyle = '#111419';
      cctx.fillRect(0, 0, 512, 14);
      cctx.fillRect(0, 242, 512, 14);

      var map = new THREE.CanvasTexture(colorCanvas);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.ClampToEdgeWrapping;
      map.anisotropy = maxAniso;
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

      var emissiveMap = new THREE.CanvasTexture(emitCanvas);
      emissiveMap.wrapS = THREE.RepeatWrapping;
      emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
      emissiveMap.anisotropy = maxAniso;

      return { map: map, emissiveMap: emissiveMap };
    }

    function buildCampusAndHighway(maxAniso) {
      var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(240, 240),
        new THREE.MeshStandardMaterial({ color: '#14181f', roughness: 0.92, metalness: 0.06 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      // Subtle architectural grid lines
      var gridHelper = new THREE.GridHelper(120, 40, '#C6A87C', '#3c362c');
      gridHelper.position.y = 0.025;
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.18;
      scene.add(gridHelper);

      // Paved Central & Arrival Plaza Plinth
      var plazaTex = createPlazaPavingTextures(maxAniso);
      var plaza = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.36, 22),
        new THREE.MeshStandardMaterial({
          map: plazaTex.map,
          roughnessMap: plazaTex.roughnessMap,
          roughness: 0.78,
          metalness: 0.08
        })
      );
      plaza.position.set(2.0, 0.18, 0.0);
      plaza.receiveShadow = true;
      scene.add(plaza);

      var plazaEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(28.06, 0.38, 22.06)),
        new THREE.LineBasicMaterial({ color: '#C6A87C', transparent: true, opacity: 0.58 })
      );
      plazaEdge.position.set(2.0, 0.18, 0.0);
      scene.add(plazaEdge);

      // Landscaped Green Median Strips Flanking the Plaza Promenade
      var medianMat = new THREE.MeshStandardMaterial({ color: '#2b3d2e', roughness: 0.88 });
      var medianFront = new THREE.Mesh(new THREE.BoxGeometry(30, 0.24, 1.3), medianMat);
      medianFront.position.set(2.0, 0.12, 11.4);
      medianFront.receiveShadow = true;
      scene.add(medianFront);

      // Narol–Aslali Highway Frontage along X (-80 to +80) at z = 16.0
      var roadTex = createHighwayTexture(maxAniso);
      var highway = new THREE.Mesh(
        new THREE.BoxGeometry(170, 0.08, 8.0),
        new THREE.MeshStandardMaterial({
          map: roadTex,
          roughness: 0.82,
          metalness: 0.06
        })
      );
      highway.position.set(0, 0.04, 16.0);
      highway.receiveShadow = true;
      scene.add(highway);

      // Landscaped Canopy Trees Casting Soft Plaza Shadows
      var treeMat = new THREE.MeshStandardMaterial({ color: '#2f4532', roughness: 0.84 });
      var trunkMat = new THREE.MeshStandardMaterial({ color: '#45382e', roughness: 0.9 });
      var treeCoords = [
        [-8.5, 9.6],
        [-1.8, 9.6],
        [9.8, 9.6],
        [12.2, 4.2],
        [12.2, -5.6],
        [-9.2, -5.2]
      ];
      for (var i = 0; i < treeCoords.length; i++) {
        var tx = treeCoords[i][0];
        var tz = treeCoords[i][1];
        var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 6), trunkMat);
        trunk.position.set(tx, 1.0, tz);
        trunk.castShadow = true;
        var crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), treeMat);
        crown.position.set(tx, 2.15, tz);
        crown.scale.set(1.15, 0.88, 1.15);
        crown.castShadow = true;
        scene.add(trunk, crown);
      }

      // Warm entrance bollard lights along promenade
      var uplightPositions = [
        [6.5, 1.1, 8.5],
        [-1.0, 1.1, 8.5],
        [-7.5, 1.1, 8.5]
      ];
      for (var j = 0; j < uplightPositions.length; j++) {
        var lp = uplightPositions[j];
        var pl = new THREE.PointLight('#ffbe6b', 2.0, 16, 1.6);
        pl.position.set(lp[0], lp[1], lp[2]);
        scene.add(pl);
        plazaUplights.push(pl);
      }
    }

    function buildProcedural8StoryComplex(maxAniso) {
      var travPBR = createTravertinePBRTextures(maxAniso);
      var travertineMat = new THREE.MeshStandardMaterial({
        color: '#dfd2be',
        map: travPBR.map,
        roughnessMap: travPBR.roughnessMap,
        roughness: 0.65,
        metalness: 0.06
      });
      var obsidianFrameMat = new THREE.MeshStandardMaterial({
        color: '#1b1e26',
        roughness: 0.38,
        metalness: 0.62
      });
      var brassLouverMat = new THREE.MeshStandardMaterial({
        color: '#c6a87c',
        roughness: 0.25,
        metalness: 0.85
      });
      var brassEdgeMat = new THREE.LineBasicMaterial({
        color: '#C6A87C',
        transparent: true,
        opacity: 0.72
      });

      var retailTex = createGlassCurtainTextures('#ffbe6b', 1.0, maxAniso);
      var podiumTex = createGlassCurtainTextures('#ffbe6b', 0.9, maxAniso);
      var medicalTex = createGlassCurtainTextures('#f2dec2', 0.72, maxAniso);
      var corpTex = createGlassCurtainTextures('#ffbe6b', 0.82, maxAniso);

      windowGlassMaterials.retail = new THREE.MeshStandardMaterial({
        map: retailTex.map,
        emissiveMap: retailTex.emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.5,
        roughness: 0.14,
        metalness: 0.76
      });
      windowGlassMaterials.podium = new THREE.MeshStandardMaterial({
        map: podiumTex.map,
        emissiveMap: podiumTex.emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.35,
        roughness: 0.14,
        metalness: 0.78
      });
      windowGlassMaterials.medical = new THREE.MeshStandardMaterial({
        map: medicalTex.map,
        emissiveMap: medicalTex.emissiveMap,
        emissive: new THREE.Color('#ffe0b2'),
        emissiveIntensity: 0.95,
        roughness: 0.14,
        metalness: 0.78
      });
      windowGlassMaterials.corporate = new THREE.MeshStandardMaterial({
        map: corpTex.map,
        emissiveMap: corpTex.emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.2,
        roughness: 0.14,
        metalness: 0.82
      });

      complexGroup = new THREE.Group();
      complexGroup.position.set(2.2, 0.36, -0.8);
      scene.add(complexGroup);

      // Colonnade warm under-canopy accent lights
      var colLightPos = [
        [3.6, 2.7, 6.2],
        [-3.6, 2.7, 3.2]
      ];
      for (var cIdx = 0; cIdx < colLightPos.length; cIdx++) {
        var cPt = new THREE.PointLight('#ffd296', 1.6, 15, 1.6);
        cPt.position.set(colLightPos[cIdx][0], colLightPos[cIdx][1], colLightPos[cIdx][2]);
        complexGroup.add(cPt);
        colonnadeLights.push(cPt);
      }

      var zoneSpecs = [
        { id: 'ground', y: 0, height: 3.4, glassMat: windowGlassMaterials.retail, subFloors: 1, hasSkybridge: false },
        { id: 'podium', y: 3.4, height: 4.4, glassMat: windowGlassMaterials.podium, subFloors: 2, hasSkybridge: true },
        { id: 'medical', y: 7.8, height: 4.2, glassMat: windowGlassMaterials.medical, subFloors: 2, hasSkybridge: false },
        { id: 'corporate', y: 12.0, height: 6.3, glassMat: windowGlassMaterials.corporate, subFloors: 3, hasSkybridge: false }
      ];

      var wingDefs = [
        { name: 'WingA', x: 3.8, z: 1.7, w: 6.8, d: 9.8 },
        { name: 'WingB', x: -4.2, z: -2.0, w: 6.4, d: 9.2 }
      ];

      for (var zi = 0; zi < zoneSpecs.length; zi++) {
        var zSpec = zoneSpecs[zi];
        var zGroup = new THREE.Group();
        complexGroup.add(zGroup);

        var subCount = zSpec.subFloors || 1;
        var singleH = zSpec.height / subCount;

        for (var sf = 0; sf < subCount; sf++) {
          var fy = zSpec.y + sf * singleH;

          for (var wi = 0; wi < wingDefs.length; wi++) {
            var wing = wingDefs[wi];

            var glassGeo = new THREE.BoxGeometry(wing.w - 0.45, singleH - 0.26, wing.d - 0.45);
            var glass = new THREE.Mesh(glassGeo, zSpec.glassMat);
            glass.position.set(wing.x, fy + singleH / 2, wing.z);
            glass.castShadow = true;
            glass.receiveShadow = true;
            zGroup.add(glass);

            var slabGeo = new THREE.BoxGeometry(wing.w + 0.22, 0.28, wing.d + 0.22);
            var slab = new THREE.Mesh(slabGeo, travertineMat);
            slab.position.set(wing.x, fy + singleH - 0.14, wing.z);
            slab.castShadow = true;
            slab.receiveShadow = true;
            zGroup.add(slab);

            var slabEdges = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), brassEdgeMat);
            slabEdges.position.copy(slab.position);
            zGroup.add(slabEdges);

            var pierOffsets = [
              [-wing.w / 2 + 0.14, -wing.d / 2 + 0.14],
              [wing.w / 2 - 0.14, -wing.d / 2 + 0.14],
              [-wing.w / 2 + 0.14, wing.d / 2 - 0.14],
              [wing.w / 2 - 0.14, wing.d / 2 - 0.14]
            ];
            for (var pi = 0; pi < pierOffsets.length; pi++) {
              var pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, singleH, 0.42), travertineMat);
              pier.position.set(wing.x + pierOffsets[pi][0], fy + singleH / 2, wing.z + pierOffsets[pi][1]);
              pier.castShadow = true;
              zGroup.add(pier);
            }

            for (var lz = -wing.d / 2 + 1.1; lz <= wing.d / 2 - 1.1; lz += 1.55) {
              var finGeo = new THREE.BoxGeometry(0.14, singleH - 0.24, 0.08);
              var fin = new THREE.Mesh(finGeo, sf % 2 === 0 ? brassLouverMat : obsidianFrameMat);
              fin.position.set(wing.x + wing.w / 2 - 0.14, fy + singleH / 2, wing.z + lz);
              zGroup.add(fin);

              var finEdges = new THREE.LineSegments(new THREE.EdgesGeometry(finGeo), brassEdgeMat);
              finEdges.position.copy(fin.position);
              zGroup.add(finEdges);
            }
          }

          if (zSpec.hasSkybridge && sf === 0) {
            var bridgeGlass = new THREE.Mesh(
              new THREE.BoxGeometry(4.2, singleH - 0.3, 3.2),
              zSpec.glassMat
            );
            bridgeGlass.position.set(-0.2, fy + singleH / 2, -0.2);
            bridgeGlass.castShadow = true;

            var bridgeRoofGeo = new THREE.BoxGeometry(4.5, 0.26, 3.4);
            var bridgeRoof = new THREE.Mesh(bridgeRoofGeo, obsidianFrameMat);
            bridgeRoof.position.set(-0.2, fy + singleH - 0.13, -0.2);

            var bridgeEdges = new THREE.LineSegments(new THREE.EdgesGeometry(bridgeRoofGeo), brassEdgeMat);
            bridgeEdges.position.copy(bridgeRoof.position);

            var bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.24, 3.4), travertineMat);
            bridgeFloor.position.set(-0.2, fy + 0.12, -0.2);

            zGroup.add(bridgeGlass, bridgeRoof, bridgeEdges, bridgeFloor);
          }
        }

        var ringEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(16.2, 0.24, 15.0)),
          new THREE.LineBasicMaterial({ color: '#D96B27', transparent: true, opacity: 0.0 })
        );
        ringEdges.position.set(-0.2, zSpec.y + 0.18, -0.2);
        zGroup.add(ringEdges);
        floorHighlightRings[zSpec.id] = ringEdges.material;
      }

      // Grand Front Cantilevered Travertine Arrival Canopy facing Highway (+Z)
      var canopyGeo = new THREE.BoxGeometry(5.6, 0.32, 3.8);
      var canopyRoof = new THREE.Mesh(canopyGeo, travertineMat);
      canopyRoof.position.set(3.8, 3.28, 7.6);
      canopyRoof.castShadow = true;

      var canopyBrass = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.09, 3.88), brassLouverMat);
      canopyBrass.position.set(3.8, 3.1, 7.6);

      var canopyEdge = new THREE.LineSegments(new THREE.EdgesGeometry(canopyGeo), brassEdgeMat);
      canopyEdge.position.copy(canopyRoof.position);

      var col1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 0.32), obsidianFrameMat);
      col1.position.set(1.4, 1.55, 9.1);
      var col2 = col1.clone();
      col2.position.set(6.2, 1.55, 9.1);

      complexGroup.add(canopyRoof, canopyBrass, canopyEdge, col1, col2);

      // Rooftop Crowns
      for (var wj = 0; wj < wingDefs.length; wj++) {
        var rw = wingDefs[wj];
        var crownGeo = new THREE.BoxGeometry(rw.w - 1.1, 0.72, rw.d - 1.3);
        var crown = new THREE.Mesh(crownGeo, obsidianFrameMat);
        crown.position.set(rw.x, 18.66, rw.z);
        var crownEdge = new THREE.LineSegments(new THREE.EdgesGeometry(crownGeo), brassEdgeMat);
        crownEdge.position.copy(crown.position);
        complexGroup.add(crown, crownEdge);
      }
    }

    // =========================================================================
    // NIGHT VIEW: DEPTH-CALIBRATED 3D STARFIELD & BOULEVARD MICRO-MOTES
    // =========================================================================
    function createRadialStarSprite() {
      var c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      var ctx = c.getContext('2d');
      var g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      g.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(0.6, 'rgba(255, 255, 255, 0.22)');
      g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);

      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function buildDepthCalibratedStarfieldAndMotes() {
      var spriteTex = createRadialStarSprite();
      var starCount = isCompactViewport ? SPATIAL_CONFIG.STAR_COUNT_MOBILE : SPATIAL_CONFIG.STAR_COUNT_DESKTOP;

      var positions = new Float32Array(starCount * 3);
      var colors = new Float32Array(starCount * 3);
      var baseSizes = new Float32Array(starCount);
      var phases = new Float32Array(starCount);

      var palette = [
        new THREE.Color('#FFFFFF'),
        new THREE.Color('#F7E3C3'),
        new THREE.Color('#C4DCFF')
      ];
      var shells = [105, 155, 210];

      for (var i = 0; i < starCount; i++) {
        var shellR = shells[i % 3] + (Math.random() - 0.5) * 24;
        var theta = Math.random() * Math.PI * 2;
        var phi = Math.acos(0.05 + Math.random() * 0.65); // Rich spread from horizon to zenith above y > 4

        var x = shellR * Math.sin(phi) * Math.cos(theta);
        var y = Math.max(5, shellR * Math.cos(phi));
        var z = shellR * Math.sin(phi) * Math.sin(theta);

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        var col = palette[i % palette.length];
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;

        baseSizes[i] = 2.8 + Math.random() * 2.8;
        phases[i] = Math.random() * Math.PI * 2;
      }

      var starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      starGeo.setAttribute('aBaseSize', new THREE.BufferAttribute(baseSizes, 1));
      starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

      starMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uSprite: { value: spriteTex },
          uTime: { value: 0 },
          uZoomFactor: { value: 1.0 },
          uOpacity: { value: 0.95 }
        },
        vertexShader: [
          'attribute float aBaseSize;',
          'attribute float aPhase;',
          'attribute vec3 color;',
          'uniform float uTime;',
          'uniform float uZoomFactor;',
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main() {',
          '  vColor = color;',
          '  float shimmer = 0.84 + 0.16 * sin(uTime * 1.9 + aPhase);',
          '  vAlpha = 0.68 + 0.32 * sin(uTime * 2.3 + aPhase * 1.3);',
          '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
          '  gl_PointSize = clamp(aBaseSize * uZoomFactor * shimmer * (290.0 / -mvPosition.z), 2.0, 14.0);',
          '  gl_Position = projectionMatrix * mvPosition;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D uSprite;',
          'uniform float uOpacity;',
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main() {',
          '  vec4 tex = texture2D(uSprite, gl_PointCoord);',
          '  float alpha = tex.a * vAlpha * uOpacity;',
          '  if (alpha < 0.01) discard;',
          '  gl_FragColor = vec4(vColor * tex.rgb, alpha);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      var starPoints = new THREE.Points(starGeo, starMaterial);
      scene.add(starPoints);

      // 120 Warm Golden Boulevard Micro-Motes
      var moteCount = SPATIAL_CONFIG.MOTE_COUNT;
      var mPos = new Float32Array(moteCount * 3);
      var mSize = new Float32Array(moteCount);
      var mPhase = new Float32Array(moteCount);

      for (var m = 0; m < moteCount; m++) {
        mPos[m * 3] = (Math.random() - 0.5) * 34;
        mPos[m * 3 + 1] = 0.8 + Math.random() * 8.5;
        mPos[m * 3 + 2] = 4.0 + (Math.random() - 0.3) * 18;
        mSize[m] = 1.1 + Math.random() * 1.3;
        mPhase[m] = Math.random() * Math.PI * 2;
      }

      var moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
      moteGeo.setAttribute('aBaseSize', new THREE.BufferAttribute(mSize, 1));
      moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));

      moteMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uSprite: { value: spriteTex },
          uTime: { value: 0 },
          uZoomFactor: { value: 1.0 },
          uOpacity: { value: 0.72 }
        },
        vertexShader: [
          'attribute float aBaseSize;',
          'attribute float aPhase;',
          'uniform float uTime;',
          'uniform float uZoomFactor;',
          'varying float vAlpha;',
          'void main() {',
          '  vec3 p = position;',
          '  p.x += sin(uTime * 0.45 + aPhase) * 0.9;',
          '  p.y += cos(uTime * 0.6 + aPhase * 1.2) * 0.45;',
          '  vAlpha = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase);',
          '  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);',
          '  gl_PointSize = clamp(aBaseSize * uZoomFactor * (140.0 / -mvPosition.z), 1.5, 9.0);',
          '  gl_Position = projectionMatrix * mvPosition;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D uSprite;',
          'uniform float uOpacity;',
          'varying float vAlpha;',
          'void main() {',
          '  vec4 tex = texture2D(uSprite, gl_PointCoord);',
          '  float alpha = tex.a * vAlpha * uOpacity;',
          '  if (alpha < 0.01) discard;',
          '  gl_FragColor = vec4(vec3(0.98, 0.76, 0.44) * tex.rgb, alpha);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      var motePoints = new THREE.Points(moteGeo, moteMaterial);
      scene.add(motePoints);
    }

    // =========================================================================
    // LIVING DAYLIGHT CAMPUS: 3 INSTANCEDMESH DRAW CALLS (BIRDS, CARS, PEOPLE)
    // =========================================================================
    function createCarAtlasTextures() {
      // UV-packed car surface atlas:
      // u: 0.0..0.35 = Neutral Body, 0.35..0.60 = Dark Tinted Cabin,
      //    0.60..0.80 = White Headlight, 0.80..1.0 = Red Taillight
      var c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      var ctx = c.getContext('2d');

      var ec = document.createElement('canvas');
      ec.width = 256;
      ec.height = 64;
      var ectx = ec.getContext('2d');

      ctx.fillStyle = '#ffffff'; // Body modulated by instanceColor
      ctx.fillRect(0, 0, 90, 64);
      ctx.fillStyle = '#18202c'; // Tinted glass cabin
      ctx.fillRect(90, 0, 64, 64);
      ctx.fillStyle = '#f8fbff'; // Headlights
      ctx.fillRect(154, 0, 50, 64);
      ctx.fillStyle = '#d92b2b'; // Taillights
      ctx.fillRect(204, 0, 52, 64);

      ectx.fillStyle = '#000000';
      ectx.fillRect(0, 0, 154, 64);
      ectx.fillStyle = '#ffffff';
      ectx.fillRect(154, 0, 50, 64);
      ectx.fillStyle = '#ff2e2e';
      ectx.fillRect(204, 0, 52, 64);

      var map = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
      var emissiveMap = new THREE.CanvasTexture(ec);
      return { map: map, emissiveMap: emissiveMap };
    }

    function assignPlanarAtlasUV(geo, uVal) {
      var count = geo.attributes.position.count;
      var uvs = new Float32Array(count * 2);
      for (var i = 0; i < count; i++) {
        uvs[i * 2] = uVal;
        uvs[i * 2 + 1] = 0.5;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      return geo;
    }

    function mergeSimpleGeometries(geometries) {
      var totalVerts = 0;
      var totalIndices = 0;
      var prepared = [];
      for (var i = 0; i < geometries.length; i++) {
        var g = geometries[i].index ? geometries[i].toNonIndexed() : geometries[i];
        prepared.push(g);
        totalVerts += g.attributes.position.count;
      }
      var pos = new Float32Array(totalVerts * 3);
      var norm = new Float32Array(totalVerts * 3);
      var uv = new Float32Array(totalVerts * 2);
      var offset = 0;
      for (var j = 0; j < prepared.length; j++) {
        var pg = prepared[j];
        var cnt = pg.attributes.position.count;
        pos.set(pg.attributes.position.array, offset * 3);
        norm.set(pg.attributes.normal.array, offset * 3);
        uv.set(pg.attributes.uv.array, offset * 2);
        offset += cnt;
      }
      var merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
      merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return merged;
    }

    function buildLivingCampusInstancedMeshes() {
      // 1) SOARING BIRDS (1 InstancedMesh Draw Call)
      var birdVerts = new Float32Array([
        // Left swept wing
        0.0, 0.0, 0.3, -0.78, 0.22, -0.1, 0.0, 0.0, -0.18,
        // Right swept wing
        0.0, 0.0, 0.3, 0.0, 0.0, -0.18, 0.78, 0.22, -0.1
      ]);
      var birdGeo = new THREE.BufferGeometry();
      birdGeo.setAttribute('position', new THREE.BufferAttribute(birdVerts, 3));
      birdGeo.computeVertexNormals();

      var birdMat = new THREE.MeshStandardMaterial({
        color: '#20242c',
        roughness: 0.68,
        side: THREE.DoubleSide
      });

      var birdCount = SPATIAL_CONFIG.BIRD_COUNT;
      birdsInstanced = new THREE.InstancedMesh(birdGeo, birdMat, birdCount);
      birdsInstanced.castShadow = false;
      scene.add(birdsInstanced);

      for (var b = 0; b < birdCount; b++) {
        var flock = b < Math.floor(birdCount / 2) ? 0 : 1;
        birdMeta.push({
          flock: flock,
          centerX: flock === 0 ? 1.5 : -4.0,
          centerZ: flock === 0 ? -1.5 : 3.5,
          radius: (flock === 0 ? 11 : 15) + (b % 4) * 1.8,
          height: 20.5 + (b % 5) * 1.5,
          speed: (flock === 0 ? 0.28 : -0.22) + (b % 3) * 0.03,
          phase: b * 0.72
        });
      }

      // 2) MOVING HIGHWAY VEHICLES (1 Single InstancedMesh Draw Call via UV Atlas!)
      var bodyGeo = assignPlanarAtlasUV(new THREE.BoxGeometry(2.1, 0.44, 0.92), 0.16);
      bodyGeo.translate(0, 0.28, 0);

      var cabinGeo = assignPlanarAtlasUV(new THREE.BoxGeometry(1.12, 0.34, 0.8), 0.48);
      cabinGeo.translate(-0.1, 0.65, 0);

      var headGeo = assignPlanarAtlasUV(new THREE.BoxGeometry(0.08, 0.13, 0.68), 0.7);
      headGeo.translate(1.06, 0.32, 0);

      var tailGeo = assignPlanarAtlasUV(new THREE.BoxGeometry(0.08, 0.13, 0.68), 0.9);
      tailGeo.translate(-1.06, 0.32, 0);

      var carMergedGeo = mergeSimpleGeometries([bodyGeo, cabinGeo, headGeo, tailGeo]);
      var carTex = createCarAtlasTextures();

      carMaterial = new THREE.MeshStandardMaterial({
        map: carTex.map,
        emissiveMap: carTex.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.05,
        roughness: 0.32,
        metalness: 0.55
      });

      var carCount = SPATIAL_CONFIG.CAR_COUNT;
      carsInstanced = new THREE.InstancedMesh(carMergedGeo, carMaterial, carCount);
      carsInstanced.castShadow = true;
      scene.add(carsInstanced);

      var carColors = [
        new THREE.Color('#d9d4cb'),
        new THREE.Color('#4d5563'),
        new THREE.Color('#8c7a62'),
        new THREE.Color('#272c36'),
        new THREE.Color('#b69e7a')
      ];

      for (var c = 0; c < carCount; c++) {
        var dir = c % 2 === 0 ? 1 : -1;
        var laneZ = dir === 1 ? 14.0 : 18.0;
        carsInstanced.setColorAt(c, carColors[c % carColors.length]);
        carMeta.push({
          dir: dir,
          z: laneZ + ((c % 3) - 1) * 0.12,
          x: -75 + (c * (150 / carCount)) + (c % 2) * 4,
          speed: (9.5 + (c % 4) * 2.2) * dir
        });
      }
      if (carsInstanced.instanceColor) carsInstanced.instanceColor.needsUpdate = true;

      // 3) STROLLING ARCHITECTURAL SCALE PEDESTRIANS (1 InstancedMesh Draw Call)
      var torsoGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.72, 8);
      torsoGeo.translate(0, 0.36, 0);
      var headGeoP = new THREE.SphereGeometry(0.11, 8, 8);
      headGeoP.translate(0, 0.84, 0);

      // Assign dummy UVs for clean merge
      assignPlanarAtlasUV(torsoGeo, 0.5);
      assignPlanarAtlasUV(headGeoP, 0.5);
      var pedGeo = mergeSimpleGeometries([torsoGeo, headGeoP]);

      var pedMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.78,
        metalness: 0.05
      });

      var pedCount = SPATIAL_CONFIG.PEDESTRIAN_COUNT;
      pedsInstanced = new THREE.InstancedMesh(pedGeo, pedMat, pedCount);
      pedsInstanced.castShadow = true;
      scene.add(pedsInstanced);

      var pedPalette = [
        new THREE.Color('#2d313b'),
        new THREE.Color('#cbb89d'),
        new THREE.Color('#34465c'),
        new THREE.Color('#ded8ce'),
        new THREE.Color('#5a5146')
      ];

      for (var p = 0; p < pedCount; p++) {
        pedsInstanced.setColorAt(p, pedPalette[p % pedPalette.length]);
        var pathType = p % 3;
        pedMeta.push({
          pathType: pathType,
          t: Math.random() * Math.PI * 2,
          dir: p % 2 === 0 ? 1 : -1,
          speed: 0.25 + (p % 5) * 0.06,
          baseX: pathType === 0 ? -9 + (p % 9) * 2.2 : pathType === 1 ? 2.5 : -10 + (p % 8) * 2.6,
          baseZ: pathType === 0 ? 7.6 + (p % 3) * 0.65 : pathType === 1 ? 2.2 : 9.8 + (p % 2) * 0.45,
          radius: 2.2 + (p % 4) * 0.8,
          isNightWalker: p < Math.ceil(pedCount * 0.3) // 30% evening activity
        });
      }
      if (pedsInstanced.instanceColor) pedsInstanced.instanceColor.needsUpdate = true;
    }

    function updateLivingCampus(elapsed, dt) {
      if (!dummy) return;
      var slider = state.sunProgress;

      // 1) Birds (visible when slider < 55, smoothly tucking away as night rises)
      if (birdsInstanced) {
        var birdScaleTarget = 1.0 - smoothstep(42, 58, slider);
        for (var b = 0; b < birdMeta.length; b++) {
          var bm = birdMeta[b];
          if (birdScaleTarget <= 0.02) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            birdsInstanced.setMatrixAt(b, dummy.matrix);
            continue;
          }
          var ang = elapsed * bm.speed + bm.phase;
          var x = bm.centerX + Math.cos(ang) * bm.radius;
          var z = bm.centerZ + Math.sin(ang) * (bm.radius * 0.78);
          var y = bm.height + Math.sin(elapsed * 0.9 + bm.phase) * 1.1;

          dummy.position.set(x, y, z);
          var dx = -Math.sin(ang) * bm.speed;
          var dz = Math.cos(ang) * bm.speed * 0.78;
          dummy.rotation.set(0, Math.atan2(dx, dz), Math.sin(ang) * 0.18);
          var wingFlap = 0.45 + 0.55 * Math.sin(elapsed * 7.8 + bm.phase * 2.0);
          dummy.scale.set(birdScaleTarget, birdScaleTarget * wingFlap, birdScaleTarget);
          dummy.updateMatrix();
          birdsInstanced.setMatrixAt(b, dummy.matrix);
        }
        birdsInstanced.instanceMatrix.needsUpdate = true;
      }

      // 2) Highway Vehicles (active both Day & Night, headlights/taillights glow at slider >= 50)
      if (carsInstanced) {
        var speedMul = SPATIAL_CONFIG.TRAFFIC_SPEED_MULTIPLIER;
        for (var c = 0; c < carMeta.length; c++) {
          var cm = carMeta[c];
          cm.x += cm.speed * speedMul * dt;
          if (cm.x > 75) cm.x = -75;
          if (cm.x < -75) cm.x = 75;

          dummy.position.set(cm.x, 0.08, cm.z);
          dummy.rotation.set(0, cm.dir === 1 ? 0 : Math.PI, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          carsInstanced.setMatrixAt(c, dummy.matrix);
        }
        carsInstanced.instanceMatrix.needsUpdate = true;

        if (carMaterial) {
          var headLightPower = slider >= 50 ? lerp(0.8, 2.35, (slider - 50) / 50) : 0.04;
          carMaterial.emissiveIntensity = headLightPower;
        }
      }

      // 3) Plaza Scale Pedestrians (100% in Day < 60, 30% evening walkers at Night >= 60)
      if (pedsInstanced) {
        var isEvening = slider >= 60;
        for (var p = 0; p < pedMeta.length; p++) {
          var pm = pedMeta[p];
          var active = !isEvening || pm.isNightWalker;
          if (!active) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            pedsInstanced.setMatrixAt(p, dummy.matrix);
            continue;
          }

          pm.t += pm.speed * dt * pm.dir;
          var px, pz, heading;
          if (pm.pathType === 1) {
            // Central courtyard loop
            px = pm.baseX + Math.cos(pm.t) * pm.radius;
            pz = pm.baseZ + Math.sin(pm.t) * (pm.radius * 0.72);
            heading = Math.atan2(-Math.sin(pm.t) * pm.dir, Math.cos(pm.t) * pm.dir);
          } else {
            // Promenade boardwalk patrol along ground retail & sidewalk
            var span = 7.5;
            var s = Math.sin(pm.t * 0.55);
            px = pm.baseX + s * span;
            pz = pm.baseZ + Math.cos(pm.t * 0.35) * 0.35;
            heading = Math.cos(pm.t * 0.55) * pm.dir >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          }

          var bob = Math.abs(Math.sin(elapsed * 5.2 + p)) * 0.055;
          dummy.position.set(px, 0.36 + bob, pz);
          dummy.rotation.set(0, heading, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pedsInstanced.setMatrixAt(p, dummy.matrix);
        }
        pedsInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    function updateFloorHighlights() {
      var keys = Object.keys(floorHighlightRings);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        floorHighlightRings[k].opacity = state.activeZone === k ? 0.9 : 0.0;
      }
    }

    function updateSolarRig() {
      if (!sunLight || !scene) return;
      var val = state.sunProgress;
      syncMobileBlurScrim(val);
      var nightT = val / 100;

      // Sky & Fog: #E6E0D4 (Warm Daylight) <-> #090B10 (Deep Architectural Night)
      var daySky = new THREE.Color('#E6E0D4');
      var nightSky = new THREE.Color('#090B10');
      var skyMix = daySky.clone().lerp(nightSky, smoothstep(0.15, 0.85, nightT));
      scene.background.copy(skyMix);
      scene.fog.color.copy(skyMix);

      // Sun Light (28, 42, 24) #FFF5E4 int 2.4 <-> Moon Light (-16, 26, -14) #7FA4D8 int 0.45
      var sunPos = new THREE.Vector3(28, 42, 24);
      var moonPos = new THREE.Vector3(-16, 26, -14);
      sunLight.position.copy(sunPos).lerp(moonPos, nightT);

      var sunColor = new THREE.Color('#FFF5E4');
      var moonColor = new THREE.Color('#7FA4D8');
      sunLight.color.copy(sunColor).lerp(moonColor, nightT);
      sunLight.intensity = lerp(2.4, 0.45, nightT);

      ambientLight.intensity = lerp(1.4, 0.42, nightT);
      hemiLight.intensity = lerp(1.1, 0.42, nightT);

      // Interior Window Emissive: 0.12 Day -> 1.65 Night
      var dollyBoost = 1 + smoothstep(0.45, 0.85, state.scrollProgress) * 0.25;
      var windowEmissive = lerp(0.12, 1.65, smoothstep(0.32, 0.85, nightT)) * dollyBoost;
      if (windowGlassMaterials.retail) windowGlassMaterials.retail.emissiveIntensity = windowEmissive;
      if (windowGlassMaterials.podium) windowGlassMaterials.podium.emissiveIntensity = windowEmissive * 0.9;
      if (windowGlassMaterials.medical) windowGlassMaterials.medical.emissiveIntensity = windowEmissive * 0.72;
      if (windowGlassMaterials.corporate) windowGlassMaterials.corporate.emissiveIntensity = windowEmissive * 0.85;

      if (lobbyGlowLight) {
        lobbyGlowLight.intensity = lerp(0.2, 3.2, smoothstep(0.38, 0.85, nightT)) * dollyBoost;
      }
      for (var c = 0; c < colonnadeLights.length; c++) {
        colonnadeLights[c].intensity = lerp(0.15, 1.85, smoothstep(0.38, 0.85, nightT));
      }
      for (var i = 0; i < plazaUplights.length; i++) {
        plazaUplights[i].intensity = lerp(0.15, 2.8, smoothstep(0.38, 0.85, nightT));
      }

      // Starfield & Micro-Motes Crossfade: 0.0 below 45 -> 0.95 at 100
      var starAlpha = val < 45 ? 0.0 : smoothstep(45, 100, val) * 0.95;
      if (starMaterial) starMaterial.uniforms.uOpacity.value = starAlpha;
      if (moteMaterial) moteMaterial.uniforms.uOpacity.value = starAlpha * 0.78;
    }

    // =========================================================================
    // TIER 2: FALLBACK PERSPECTIVE PUSH-IN (Reduced Motion / No WebGL)
    // =========================================================================
    function updateMobilePerspectivePushIn() {
      if (!mobileParallaxRig || prefersReducedMotion) return;
      var p = state.scrollProgress;
      var scale = 1.0 + p * 0.24;
      var tx = -p * 26;
      var ty = p * 18;
      var rx = (0.5 - p) * 4.5;
      var ry = p * 5.0;
      mobileParallaxRig.style.transform =
        'translate3d(' +
        tx.toFixed(1) +
        'px, ' +
        ty.toFixed(1) +
        'px, 0) scale(' +
        scale.toFixed(3) +
        ') rotateX(' +
        rx.toFixed(2) +
        'deg) rotateY(' +
        ry.toFixed(2) +
        'deg)';
    }

    function initFallbackEngine() {
      stageEl.classList.add('is-fallback-mode');
      fallbackCtx = fallbackCanvas.getContext('2d');
      var resizeFallback = function () {
        var dpr = Math.min(global.devicePixelRatio || 1, 2);
        var w = stageEl.clientWidth;
        var h = Math.max(stageEl.clientHeight, 1);
        fallbackCanvas.width = Math.round(w * dpr);
        fallbackCanvas.height = Math.round(h * dpr);
        fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderFallbackFrame();
      };
      global.addEventListener('resize', resizeFallback);
      if (posterEl && posterEl.complete) resizeFallback();
      else if (posterEl) posterEl.addEventListener('load', resizeFallback, { once: true });
      updateMobilePerspectivePushIn();
      cleanupFns.push(function () {
        global.removeEventListener('resize', resizeFallback);
      });
    }

    function renderFallbackFrame() {
      if (!fallbackCtx) return;
      var w = stageEl.clientWidth;
      var h = Math.max(stageEl.clientHeight, 1);
      fallbackCtx.clearRect(0, 0, w, h);
    }

    function supportsWebGL() {
      try {
        var c = document.createElement('canvas');
        return !!(global.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch (e) {
        return false;
      }
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function smoothstep(edge0, edge1, x) {
      var t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    }

    return {
      getMode: function () {
        return state.mode;
      },
      setScrollProgress: setScrollProgress,
      setSunProgress: setSunProgress,
      focusZone: focusZone,
      resetCamera: resetCamera,
      destroy: function () {
        stopLoop();
        for (var i = 0; i < cleanupFns.length; i++) cleanupFns[i]();
      }
    };
  }

  global.VeridianSpatial = {
    SPATIAL_CONFIG: SPATIAL_CONFIG,
    createSpatialEngine: createSpatialEngine
  };
})(window);
