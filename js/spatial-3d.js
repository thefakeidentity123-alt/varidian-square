/**
 * VERIDIAN SQUARE — UMD 3D Architectural Spatial Engine (Three.js r160)
 * --------------------------------------------------------------------------
 * Zero ES module imports: runs reliably over HTTP, static hosts, and file://.
 * Builds a high-contrast 8-story dual-wing commercial complex with travertine
 * podium columns, arrival canopy, Champagne Brass (#C6A87C) EdgesGeometry
 * mullions, continuous live animation + mouse parallax, and real-time
 * Sun/Moon atmospheric lighting.
 */
(function (global) {
  'use strict';

  var SPATIAL_CONFIG = {
    MODEL_GLB_PATH: null,
    CAMERA_SCRUB_SPEED: 1.2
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
    var canWebGL = !!THREE && !prefersReducedMotion && supportsWebGL();

    var state = {
      mode: canWebGL ? 'webgl-3d' : 'fallback-25d',
      scrollProgress: 0,
      sunProgress: 85, // 0 = Full Daylight Sun, 100 = Illuminated Night Moon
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
    var plazaUplights = [];
    var posCurve = null;
    var lookCurve = null;
    var fallbackCtx = null;
    var fallbackTouchYaw = 0;

    var calloutAnchors = THREE
      ? {
          retail: new THREE.Vector3(7.2, 3.4, 5.2),
          parking: new THREE.Vector3(12.2, 0.8, -5.0)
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

    // Pause RAF when Hero scrolls completely off-screen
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

    function setSunProgress(val) {
      state.sunProgress = Math.max(0, Math.min(100, val));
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
      fallbackTouchYaw = 0;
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
    // TIER 1: REAL-TIME THREE.JS 8-STORY ARCHITECTURAL TOWER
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
      scene.fog = new THREE.FogExp2('#090B10', 0.0075);

      camera = new THREE.PerspectiveCamera(
        40,
        stageEl.clientWidth / Math.max(stageEl.clientHeight, 1),
        0.5,
        220
      );

      // Continuous Scroll Camera Path: Wide Aerial (y:26, z:44) -> 45deg Sweep -> Closer Main Facade (y:10, z:22) -> Canopy Dolly
      posCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-12, 26, 44),
          new THREE.Vector3(21, 14, 27),
          new THREE.Vector3(10.5, 10, 22),
          new THREE.Vector3(8.5, 6.2, 15.5)
        ],
        false,
        'centripetal',
        0.5
      );

      lookCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-2.5, 6.5, 0),
          new THREE.Vector3(1.2, 6.2, 0),
          new THREE.Vector3(3.2, 5.2, 0.5),
          new THREE.Vector3(3.6, 3.8, 0.6)
        ],
        false,
        'centripetal',
        0.5
      );

      // Lighting Rig
      ambientLight = new THREE.AmbientLight('#a0aec4', 0.5);
      scene.add(ambientLight);

      hemiLight = new THREE.HemisphereLight('#c8d8f0', '#2b241d', 0.5);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight('#7fa4d8', 0.65);
      sunLight.position.set(28, 42, 24);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 110;
      sunLight.shadow.camera.left = -32;
      sunLight.shadow.camera.right = 32;
      sunLight.shadow.camera.top = 34;
      sunLight.shadow.camera.bottom = -28;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      lobbyGlowLight = new THREE.PointLight('#ffbe6b', 2.4, 22, 1.5);
      lobbyGlowLight.position.set(7.4, 2.6, 2.5);
      scene.add(lobbyGlowLight);

      buildCampusPlaza();
      buildProcedural8StoryComplex();
      updateSolarRig();
      updateFloorHighlights();

      // Mouse parallax + Orbit Drag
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

      loopTick = function () {
        var elapsed = (performance.now() - state.startTime) * 0.001;
        state.smoothScrollP += (state.scrollProgress - state.smoothScrollP) * 0.1;
        state.curYaw += (state.userYawOffset - state.curYaw) * 0.08;
        state.curPitch += (state.userPitchOffset - state.curPitch) * 0.08;
        state.smoothMouseX += (state.mouseNormX - state.smoothMouseX) * 0.05;
        state.smoothMouseY += (state.mouseNormY - state.smoothMouseY) * 0.05;

        var u = mapScrollToCurveT(state.smoothScrollP);
        posCurve.getPointAt(u, tmpPos);
        lookCurve.getPointAt(u, tmpLook);

        // Live gentle orbital breathing + mouse parallax response
        var liveOrbitYaw = Math.sin(elapsed * 0.35) * 0.075 + state.smoothMouseX * 0.065;
        var livePitchShift = Math.cos(elapsed * 0.28) * 0.45 - state.smoothMouseY * 0.9;

        offsetVec.copy(tmpPos).sub(tmpLook);
        offsetVec.applyAxisAngle(yAxis, state.curYaw + liveOrbitYaw);
        offsetVec.y = Math.max(2.5, offsetVec.y + state.curPitch * 10 + livePitchShift);
        camera.position.copy(tmpLook).add(offsetVec);
        camera.lookAt(tmpLook);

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
        var px = Math.max(w * 0.44, Math.min(w - 250, (v.x * 0.5 + 0.5) * w));
        var py = Math.max(95, Math.min(h - 140, (-v.y * 0.5 + 0.5) * h));
        item.el.style.transform = 'translate3d(' + px.toFixed(1) + 'px, ' + py.toFixed(1) + 'px, 0)';
      }
    }

    function updateCalloutVisibility() {
      if (!callouts) return;
      var showSweep = state.scrollProgress >= 0.18 && state.scrollProgress <= 0.68;
      if (callouts.retail) callouts.retail.classList.toggle('is-visible', showSweep);
      if (callouts.parking) callouts.parking.classList.toggle('is-visible', showSweep);

      if (state.mode === 'fallback-25d' && showSweep) {
        var t = (state.scrollProgress - 0.18) / 0.5;
        var w = stageEl.clientWidth;
        var h = Math.max(stageEl.clientHeight, 1);
        if (callouts.retail) {
          callouts.retail.style.transform =
            'translate3d(' + (w * 0.38 - t * 18).toFixed(1) + 'px, ' + (h * 0.34).toFixed(1) + 'px, 0)';
        }
        if (callouts.parking) {
          callouts.parking.style.transform =
            'translate3d(' + (w * 0.12 + t * 22).toFixed(1) + 'px, ' + (h * 0.22).toFixed(1) + 'px, 0)';
        }
      }
    }

    function buildCampusPlaza() {
      var groundGeo = new THREE.PlaneGeometry(180, 180);
      var groundMat = new THREE.MeshStandardMaterial({
        color: '#12161d',
        roughness: 0.9,
        metalness: 0.08
      });
      var ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      // Subtle Architectural Plaza Grid Lines in Champagne Brass
      var gridHelper = new THREE.GridHelper(90, 30, '#C6A87C', '#3c362c');
      gridHelper.position.y = 0.03;
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.24;
      scene.add(gridHelper);

      // Travertine Arrival Plaza Plinth
      var plaza = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.36, 24),
        new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.72, metalness: 0.12 })
      );
      plaza.position.set(2.8, 0.18, 0);
      plaza.receiveShadow = true;
      scene.add(plaza);

      // Plaza perimeter brass hairline
      var plazaEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(28.05, 0.38, 24.05)),
        new THREE.LineBasicMaterial({ color: '#C6A87C', transparent: true, opacity: 0.55 })
      );
      plazaEdge.position.set(2.8, 0.18, 0);
      scene.add(plazaEdge);

      // Narol–Aslali Highway Boulevard Strip
      var road = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.08, 64),
        new THREE.MeshStandardMaterial({ color: '#171b22', roughness: 0.85 })
      );
      road.position.set(17.2, 0.04, 0);
      scene.add(road);

      var dividerLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 58),
        new THREE.MeshBasicMaterial({ color: '#C6A87C', transparent: true, opacity: 0.6 })
      );
      dividerLine.position.set(14.0, 0.06, 0);
      scene.add(dividerLine);

      // Landscape canopy trees
      var treeMat = new THREE.MeshStandardMaterial({ color: '#2b3b2d', roughness: 0.85 });
      var trunkMat = new THREE.MeshStandardMaterial({ color: '#453930', roughness: 0.9 });
      var treeCoords = [
        [10.8, 8.2],
        [10.8, -6.2],
        [-4.5, 8.6],
        [12.0, -1.0],
        [12.0, 4.0]
      ];
      for (var i = 0; i < treeCoords.length; i++) {
        var tx = treeCoords[i][0];
        var tz = treeCoords[i][1];
        var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.3, 6), trunkMat);
        trunk.position.set(tx, 0.95, tz);
        trunk.castShadow = true;
        var crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), treeMat);
        crown.position.set(tx, 1.95, tz);
        crown.scale.set(1.15, 0.85, 1.15);
        crown.castShadow = true;
        scene.add(trunk, crown);
      }

      // Warm entrance bollard point lights
      var uplightPositions = [
        [6.8, 1.1, 6.4],
        [0.5, 1.1, 6.5],
        [9.6, 1.1, -3.8]
      ];
      for (var j = 0; j < uplightPositions.length; j++) {
        var lp = uplightPositions[j];
        var pl = new THREE.PointLight('#ffbe6b', 2.0, 16, 1.6);
        pl.position.set(lp[0], lp[1], lp[2]);
        scene.add(pl);
        plazaUplights.push(pl);
      }
    }

    function createGlassCurtainTextures(warmHex, intensityMul) {
      var colorCanvas = document.createElement('canvas');
      colorCanvas.width = 512;
      colorCanvas.height = 256;
      var cctx = colorCanvas.getContext('2d');

      var emitCanvas = document.createElement('canvas');
      emitCanvas.width = 512;
      emitCanvas.height = 256;
      var ectx = emitCanvas.getContext('2d');

      cctx.fillStyle = '#1b2633';
      cctx.fillRect(0, 0, 512, 256);

      ectx.fillStyle = '#000000';
      ectx.fillRect(0, 0, 512, 256);

      var bays = 8;
      var bayW = 512 / bays;
      for (var i = 0; i < bays; i++) {
        var bx = i * bayW;
        var lit = (i * 7 + Math.round(intensityMul * 10)) % 3 !== 0;

        var g = cctx.createLinearGradient(0, 16, 0, 240);
        g.addColorStop(0, lit ? '#465b73' : '#22303f');
        g.addColorStop(0.55, lit ? '#2f3f52' : '#18222e');
        g.addColorStop(1, '#141c26');
        cctx.fillStyle = g;
        cctx.fillRect(bx + 5, 14, bayW - 10, 228);

        if (lit) {
          var eg = ectx.createLinearGradient(0, 20, 0, 236);
          eg.addColorStop(0, warmHex);
          eg.addColorStop(0.35, warmHex);
          eg.addColorStop(1, '#331d0b');
          ectx.fillStyle = eg;
          ectx.globalAlpha = 0.92 * intensityMul;
          ectx.fillRect(bx + 7, 20, bayW - 14, 214);
          ectx.globalAlpha = 1.0;

          ectx.fillStyle = '#fff5e0';
          ectx.fillRect(bx + 12, 30, bayW - 24, 9);
        }

        // Champagne/Obsidian vertical mullions
        cctx.fillStyle = '#12151b';
        cctx.fillRect(bx, 0, 5, 256);
        cctx.fillRect(bx + bayW - 5, 0, 5, 256);
      }

      cctx.fillStyle = '#111419';
      cctx.fillRect(0, 0, 512, 14);
      cctx.fillRect(0, 242, 512, 14);

      var map = new THREE.CanvasTexture(colorCanvas);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.ClampToEdgeWrapping;
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

      var emissiveMap = new THREE.CanvasTexture(emitCanvas);
      emissiveMap.wrapS = THREE.RepeatWrapping;
      emissiveMap.wrapT = THREE.ClampToEdgeWrapping;

      return { map: map, emissiveMap: emissiveMap };
    }

    function createTravertineTexture() {
      var c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#dcd0bc';
      ctx.fillRect(0, 0, 256, 256);

      for (var y = 0; y < 256; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? 'rgba(130, 110, 84, 0.14)' : 'rgba(255, 252, 244, 0.12)';
        ctx.fillRect(0, y, 256, 30);
        ctx.fillStyle = 'rgba(72, 62, 48, 0.24)';
        ctx.fillRect(0, y + 30, 256, 2);
      }

      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function buildProcedural8StoryComplex() {
      var travertineTex = createTravertineTexture();
      var travertineMat = new THREE.MeshStandardMaterial({
        color: '#d8cab4',
        map: travertineTex,
        roughness: 0.62,
        metalness: 0.08
      });
      var obsidianFrameMat = new THREE.MeshStandardMaterial({
        color: '#1b1e26',
        roughness: 0.4,
        metalness: 0.6
      });
      var brassLouverMat = new THREE.MeshStandardMaterial({
        color: '#c6a87c',
        roughness: 0.26,
        metalness: 0.84
      });
      var brassEdgeMat = new THREE.LineBasicMaterial({
        color: '#C6A87C',
        transparent: true,
        opacity: 0.72
      });

      var retailTex = createGlassCurtainTextures('#ffbe6b', 1.0);
      var podiumTex = createGlassCurtainTextures('#ffbe6b', 0.9);
      var medicalTex = createGlassCurtainTextures('#f2dec2', 0.72);
      var corpTex = createGlassCurtainTextures('#ffbe6b', 0.82);

      windowGlassMaterials.retail = new THREE.MeshStandardMaterial({
        map: retailTex.map,
        emissiveMap: retailTex.emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.5,
        roughness: 0.16,
        metalness: 0.74
      });
      windowGlassMaterials.podium = new THREE.MeshStandardMaterial({
        map: podiumTex.map,
        emissiveMap: podiumTex.emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.35,
        roughness: 0.15,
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
      complexGroup.position.set(2.6, 0.36, -0.4);
      scene.add(complexGroup);

      // 8-Story Dual Commercial Wings: Double-Height Ground Retail Podium (Level 0) + 7 Upper Floors
      var zoneSpecs = [
        { id: 'ground', y: 0, height: 3.4, glassMat: windowGlassMaterials.retail, subFloors: 1, hasSkybridge: false },
        { id: 'podium', y: 3.4, height: 4.4, glassMat: windowGlassMaterials.podium, subFloors: 2, hasSkybridge: true },
        { id: 'medical', y: 7.8, height: 4.2, glassMat: windowGlassMaterials.medical, subFloors: 2, hasSkybridge: false },
        { id: 'corporate', y: 12.0, height: 6.3, glassMat: windowGlassMaterials.corporate, subFloors: 3, hasSkybridge: false }
      ];

      var wingDefs = [
        { name: 'WingA', x: 3.8, z: 1.7, w: 6.8, d: 10.2 },
        { name: 'WingB', x: -4.2, z: -2.2, w: 6.4, d: 9.6 }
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

            // Reflective glass curtain core
            var glassGeo = new THREE.BoxGeometry(wing.w - 0.45, singleH - 0.26, wing.d - 0.45);
            var glass = new THREE.Mesh(glassGeo, zSpec.glassMat);
            glass.position.set(wing.x, fy + singleH / 2, wing.z);
            glass.castShadow = true;
            glass.receiveShadow = true;
            zGroup.add(glass);

            // Travertine horizontal floor slab
            var slabGeo = new THREE.BoxGeometry(wing.w + 0.22, 0.28, wing.d + 0.22);
            var slab = new THREE.Mesh(slabGeo, travertineMat);
            slab.position.set(wing.x, fy + singleH - 0.14, wing.z);
            slab.castShadow = true;
            slab.receiveShadow = true;
            zGroup.add(slab);

            // Crisp Champagne Brass (#C6A87C) EdgesGeometry floor trim
            var slabEdges = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), brassEdgeMat);
            slabEdges.position.copy(slab.position);
            zGroup.add(slabEdges);

            // Corner travertine structural columns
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

            // Vertical Champagne Brass architectural louvers & EdgesGeometry mullions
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

          // Skybridge linking Wing A and Wing B at Level 01 Podium
          if (zSpec.hasSkybridge && sf === 0) {
            var bridgeGlass = new THREE.Mesh(
              new THREE.BoxGeometry(4.2, singleH - 0.3, 3.2),
              zSpec.glassMat
            );
            bridgeGlass.position.set(-0.2, fy + singleH / 2, -0.35);
            bridgeGlass.castShadow = true;

            var bridgeRoofGeo = new THREE.BoxGeometry(4.5, 0.26, 3.4);
            var bridgeRoof = new THREE.Mesh(bridgeRoofGeo, obsidianFrameMat);
            bridgeRoof.position.set(-0.2, fy + singleH - 0.13, -0.35);

            var bridgeEdges = new THREE.LineSegments(new THREE.EdgesGeometry(bridgeRoofGeo), brassEdgeMat);
            bridgeEdges.position.copy(bridgeRoof.position);

            var bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.24, 3.4), travertineMat);
            bridgeFloor.position.set(-0.2, fy + 0.12, -0.35);

            zGroup.add(bridgeGlass, bridgeRoof, bridgeEdges, bridgeFloor);
          }
        }

        // Interactive Zone Perimeter Outline
        var ringEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(16.2, 0.24, 15.2)),
          new THREE.LineBasicMaterial({ color: '#D96B27', transparent: true, opacity: 0.0 })
        );
        ringEdges.position.set(-0.2, zSpec.y + 0.18, -0.3);
        zGroup.add(ringEdges);
        floorHighlightRings[zSpec.id] = ringEdges.material;
      }

      // Grand Cantilevered Travertine & Champagne Brass Entrance Canopy
      var canopyGeo = new THREE.BoxGeometry(4.6, 0.32, 6.0);
      var canopyRoof = new THREE.Mesh(canopyGeo, travertineMat);
      canopyRoof.position.set(8.0, 3.25, 1.9);
      canopyRoof.castShadow = true;

      var canopyBrass = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.09, 6.08), brassLouverMat);
      canopyBrass.position.set(8.0, 3.07, 1.9);

      var canopyEdge = new THREE.LineSegments(new THREE.EdgesGeometry(canopyGeo), brassEdgeMat);
      canopyEdge.position.copy(canopyRoof.position);

      var col1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 0.32), obsidianFrameMat);
      col1.position.set(9.9, 1.55, -0.6);
      var col2 = col1.clone();
      col2.position.set(9.9, 1.55, 4.4);

      complexGroup.add(canopyRoof, canopyBrass, canopyEdge, col1, col2);

      // Rooftop Architectural Crowns with Brass Edges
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

    function updateFloorHighlights() {
      var keys = Object.keys(floorHighlightRings);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        floorHighlightRings[k].opacity = state.activeZone === k ? 0.9 : 0.0;
      }
    }

    // Real-Time Sun / Moon Lighting Interpolation (0 = Bright Daylight, 100 = Illuminated Night)
    function updateSolarRig() {
      if (!sunLight || !scene) return;
      var nightT = state.sunProgress / 100; // 0 = Sun, 1 = Moon

      // Sky & Fog: #E6E0D4 (Warm Daylight) <-> #090B10 (Deep Architectural Night)
      var daySky = new THREE.Color('#E6E0D4');
      var nightSky = new THREE.Color('#090B10');
      var skyMix = daySky.clone().lerp(nightSky, smoothstep(0.15, 0.85, nightT));
      scene.background.copy(skyMix);
      scene.fog.color.copy(skyMix);

      // Sun Light (28, 42, 24) #FFF5E4 int 2.4 -> Moon Light (-16, 26, -14) #7FA4D8 int 0.45
      var sunPos = new THREE.Vector3(28, 42, 24);
      var moonPos = new THREE.Vector3(-16, 26, -14);
      sunLight.position.copy(sunPos).lerp(moonPos, nightT);

      var sunColor = new THREE.Color('#FFF5E4');
      var moonColor = new THREE.Color('#7FA4D8');
      sunLight.color.copy(sunColor).lerp(moonColor, nightT);
      sunLight.intensity = lerp(2.4, 0.45, nightT);

      // Ambient & Hemisphere fill
      ambientLight.intensity = lerp(1.4, 0.42, nightT);
      hemiLight.intensity = lerp(1.05, 0.4, nightT);

      // Interior Window Emissive: 0.12 in Sun -> 1.65 in Night (#FFBE6B)
      var dollyBoost = 1 + smoothstep(0.45, 0.85, state.scrollProgress) * 0.28;
      var windowEmissive = lerp(0.12, 1.65, smoothstep(0.32, 0.85, nightT)) * dollyBoost;
      if (windowGlassMaterials.retail) windowGlassMaterials.retail.emissiveIntensity = windowEmissive;
      if (windowGlassMaterials.podium) windowGlassMaterials.podium.emissiveIntensity = windowEmissive * 0.9;
      if (windowGlassMaterials.medical) windowGlassMaterials.medical.emissiveIntensity = windowEmissive * 0.72;
      if (windowGlassMaterials.corporate) windowGlassMaterials.corporate.emissiveIntensity = windowEmissive * 0.85;

      if (lobbyGlowLight) {
        lobbyGlowLight.intensity = lerp(0.2, 3.2, smoothstep(0.38, 0.85, nightT)) * dollyBoost;
      }

      for (var i = 0; i < plazaUplights.length; i++) {
        plazaUplights[i].intensity = lerp(0.15, 2.8, smoothstep(0.38, 0.85, nightT));
      }
    }

    // =========================================================================
    // TIER 2: FALLBACK PERSPECTIVE PUSH-IN (No WebGL / Reduced Motion)
    // =========================================================================
    function updateMobilePerspectivePushIn() {
      if (!mobileParallaxRig || prefersReducedMotion) return;
      var p = state.scrollProgress;
      var scale = 1.0 + p * 0.24;
      var tx = -p * 26 + fallbackTouchYaw;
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
      if (posterEl && posterEl.complete) {
        resizeFallback();
      } else if (posterEl) {
        posterEl.addEventListener('load', resizeFallback, { once: true });
      }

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

      var nightT = state.sunProgress / 100;
      var dollyGlow = Math.max(0, Math.min(1, (state.scrollProgress - 0.35) / 0.5));
      var grad = fallbackCtx.createRadialGradient(w * 0.65, h * 0.62, 10, w * 0.65, h * 0.62, w * 0.55);
      grad.addColorStop(0, 'rgba(217, 107, 39, ' + ((0.06 + dollyGlow * 0.18) * nightT).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(15, 17, 21, 0)');
      fallbackCtx.fillStyle = grad;
      fallbackCtx.fillRect(0, 0, w, h);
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
