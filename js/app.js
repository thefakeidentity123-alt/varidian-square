/**
 * VERIDIAN SQUARE — Application Orchestration, Catalog, Horizontal Slider & DPDP Intake
 * --------------------------------------------------------------------------
 * Configuration block controls WhatsApp routing, Webhook intake, and
 * Cloudflare Turnstile verification. Zero PII is stored in localStorage.
 */

(function (global) {
  'use strict';

  var VERIDIAN_SPATIAL = global.VeridianSpatial || {};
  var createSpatialEngine = VERIDIAN_SPATIAL.createSpatialEngine;
  var SPATIAL_CONFIG = VERIDIAN_SPATIAL.SPATIAL_CONFIG || { CAMERA_SCRUB_SPEED: 1.2 };

  var VERIDIAN_CONFIG = {
    STAGING_MODE: true,
    GOOGLE_SHEETS_WEBHOOK_URL: 'https://script.google.com/macros/s/REPLACE_WITH_DEPLOYED_WEBHOOK_ID/exec',
    WHATSAPP_NUMBER: '919800000000',
    TURNSTILE_SITE_KEY: null
  };

  // 12 Curated Commercial Unit Cards (Customize unit details or add more units here)
  var UNIT_CARDS_CATALOG = [
  {
    id: 'G-104',
    title: 'Double-Height Corner Showroom',
    category: 'retail',
    categoryLabel: 'Ground Retail Showroom',
    sizeBand: 'small',
    areaSqFt: 400,
    level: 'Ground Floor • Wing A',
    facing: 'Narol–Aslali Highway Front',
    status: 'Available',
    price: '₹46.0L* Onwards',
    frontage: '18FT DOUBLE-HEIGHT CLEAR',
    useCase: 'Flagship Showroom, Banking, Pharmacy',
    summary: 'Corner double-height 18ft retail bay facing the Narol–Aslali highway promenade with uninterrupted glazing and adjacent surface parking.',
    configMatch: 'Ground Retail Showroom (300–400+ Sq.Ft.)',
    zone: 'ground'
  },
  {
    id: 'G-112',
    title: 'Main Boulevard Retail',
    category: 'retail',
    categoryLabel: 'Ground Retail Showroom',
    sizeBand: 'small',
    areaSqFt: 350,
    level: 'Ground Floor • Wing A',
    facing: 'Boulevard Promenade',
    status: 'Available',
    price: '₹40.25L* Onwards',
    frontage: '14\'-0" BOULEVARD BAY',
    useCase: 'Retail Showroom, Electronics, Lifestyle',
    summary: 'High-visibility ground colonnade bay positioned directly along the primary pedestrian arrival promenade.',
    configMatch: 'Ground Retail Showroom (300–400+ Sq.Ft.)',
    zone: 'ground'
  },
  {
    id: 'G-118',
    title: 'High-Street Boutique Bay',
    category: 'retail',
    categoryLabel: 'Ground Retail Showroom',
    sizeBand: 'small',
    areaSqFt: 300,
    level: 'Ground Floor • Wing B',
    facing: 'East Colonnade Plaza',
    status: 'Last 2 Units',
    price: '₹34.5L* Onwards',
    frontage: '12\'-0" ENTRY MODULE',
    useCase: 'Pharmacy, Optical, Service Desk',
    summary: 'Compact entry-ticket ground retail format designed for daily retail services, specialty stores, and investor leasing.',
    configMatch: 'Ground Retail Showroom (300–400+ Sq.Ft.)',
    zone: 'ground'
  },
  {
    id: 'G-124',
    title: 'Flagship Anchor Showroom',
    category: 'retail',
    categoryLabel: 'Ground Retail Showroom',
    sizeBand: 'large',
    areaSqFt: 1650,
    level: 'Ground Floor • Corner Wing',
    facing: 'Highway Corner Dual-Front',
    status: 'Available',
    price: '₹1.90 Cr* Onwards',
    frontage: '48\'-0" WRAPAROUND GLAZING',
    useCase: 'Auto Showroom, Bank Branch, Flagship Store',
    summary: 'Column-free multi-bay flagship retail plate with wraparound corner glass visibility onto the highway deceleration apron.',
    configMatch: 'Ground Retail Showroom (300–400+ Sq.Ft.)',
    zone: 'ground'
  },
  {
    id: 'FC-108',
    title: 'Sky Deck Café & Bistro',
    category: 'foodcourt',
    categoryLabel: 'Food Court & Flagship',
    sizeBand: 'medium',
    areaSqFt: 540,
    level: 'Level 01 Podium • Skybridge',
    facing: 'Central Courtyard Deck',
    status: 'Last 2 Units',
    price: '₹51.3L* Onwards',
    frontage: '18\'-0" DECK SPILLOUT',
    useCase: 'Cafe, Bistro, Espresso Lounge',
    summary: 'Positioned along the elevated glass skybridge overlooking the landscaped courtyard with dedicated exhaust and drainage shafts.',
    configMatch: 'Food Court / Cafe Deck',
    zone: 'podium'
  },
  {
    id: 'FC-114',
    title: 'Curated QSR & Roastery Pod',
    category: 'foodcourt',
    categoryLabel: 'Food Court & Flagship',
    sizeBand: 'small',
    areaSqFt: 380,
    level: 'Level 01 Podium • Food Deck',
    facing: 'Skybridge Atrium',
    status: 'Available',
    price: '₹36.1L* Onwards',
    frontage: '14\'-0" KITCHEN LINE',
    useCase: 'QSR, Bakery, Quick Dining',
    summary: 'Ready culinary service bay capturing daily corporate office staff, medical visitors, and evening family footfall.',
    configMatch: 'Food Court / Cafe Deck',
    zone: 'podium'
  },
  {
    id: 'B-102',
    title: 'Executive Banquet & Townhall Suite',
    category: 'foodcourt',
    categoryLabel: 'Food Court & Flagship',
    sizeBand: 'large',
    areaSqFt: 2400,
    level: 'Level 01 • Wing B',
    facing: 'Acoustic Courtyard Wing',
    status: 'Available',
    price: '₹1.85 Cr* Onwards',
    frontage: '60\'-0" PILLAR-FREE HALL',
    useCase: 'Banquet Hall, Conference Center, Events',
    summary: 'Full-span Level 01 hospitality floorplate with pre-function lobby, acoustic separation, and direct podium elevator banks.',
    configMatch: 'Commercial Investment Portfolio',
    zone: 'podium'
  },
  {
    id: 'M-205',
    title: 'Diagnostic & Polyclinic Wing',
    category: 'medical',
    categoryLabel: 'Medical & Diagnostics',
    sizeBand: 'medium',
    areaSqFt: 620,
    level: 'Level 02 • Medical Wing',
    facing: 'North-East Soft Daylight',
    status: 'Available',
    price: '₹48.4L* Onwards',
    frontage: '22\'-0" STRETCHER ACCESS',
    useCase: 'Clinic, Pathology Lab, Polyclinic',
    summary: 'Purpose-zoned clinical floorplate near stretcher-compatible elevators, featuring wet-point provisions and reception depth.',
    configMatch: 'Medical, Diagnostic or Wellness Suite',
    zone: 'medical'
  },
  {
    id: 'M-211',
    title: 'Specialist Consultation & Dental Suite',
    category: 'medical',
    categoryLabel: 'Medical & Diagnostics',
    sizeBand: 'small',
    areaSqFt: 350,
    level: 'Level 02 • Medical Wing',
    facing: 'Stretcher Lift Core Wing',
    status: 'Available',
    price: '₹27.3L* Onwards',
    frontage: '14\'-0" CLINICAL MODULE',
    useCase: 'Dental Clinic, Physiotherapy, Consultation',
    summary: 'Compact clinical unit engineered for two treatment chairs or physician consulting cabins with acoustic wall partitioning.',
    configMatch: 'Medical, Diagnostic or Wellness Suite',
    zone: 'medical'
  },
  {
    id: 'M-220',
    title: 'Wellness & Preventive Care Studio',
    category: 'medical',
    categoryLabel: 'Medical & Diagnostics',
    sizeBand: 'large',
    areaSqFt: 1180,
    level: 'Level 02 • Wing B',
    facing: 'Central Landscaped Plaza',
    status: 'Last 2 Units',
    price: '₹92.0L* Onwards',
    frontage: '34\'-0" PLAZA TERRACE',
    useCase: 'Fitness Studio, Rehab, Wellness Clinic',
    summary: 'Expansive multi-bay wellness floorplate overlooking central greens with natural cross-ventilation and acoustic subflooring.',
    configMatch: 'Medical, Diagnostic or Wellness Suite',
    zone: 'medical'
  },
  {
    id: 'C-402',
    title: 'Executive Corner Suite',
    category: 'corporate',
    categoryLabel: 'Corporate Offices',
    sizeBand: 'medium',
    areaSqFt: 750,
    level: 'Level 04 • Corporate Wing',
    facing: 'Dual-Aspect Corner View',
    status: 'Available',
    price: '₹48.0L* Onwards',
    frontage: '26\'-0" DUAL GLAZING',
    useCase: 'IT Office, CA Firm, Regional HQ',
    summary: 'Top-level corner corporate suite wrapped in low-E acoustic glass with uninterrupted daylight for 14–18 workstation layouts.',
    configMatch: 'Corporate / IT Office (350–2,400+ Sq.Ft.)',
    zone: 'corporate'
  },
  {
    id: 'C-306',
    title: 'Modular Corporate & IT Office',
    category: 'corporate',
    categoryLabel: 'Corporate Offices',
    sizeBand: 'small',
    areaSqFt: 350,
    level: 'Level 03 • Corporate Core',
    facing: 'North Quiet Zone',
    status: 'Available',
    price: '₹22.4L* Onwards',
    frontage: '14\'-0" WORKSTATION GRID',
    useCase: 'IT Office, Startup, Industrial Desk',
    summary: 'Quiet-zone modular office built for Vatva–Narol industrial suppliers, tech consultants, and advisory chambers.',
    configMatch: 'Corporate / IT Office (350–2,400+ Sq.Ft.)',
    zone: 'corporate'
  }
];

const TRANSIT_NODES = {
  'narol-circle': {
    title: 'Narol Circle',
    time: '4 Mins',
    dist: '1.8 km',
    role: 'BRTS & Highway Link',
    desc: 'Immediate BRTS bus interchange and junction connecting South Ahmedabad residential neighborhoods directly onto the Narol–Aslali commercial belt.'
  },
  'sp-ring-road': {
    title: 'Sardar Patel Ring Road',
    time: '6 Mins',
    dist: '2.9 km',
    role: 'Metro Ring Corridor',
    desc: 'Rapid signal-free orbital expressway linking East, West, and South Ahmedabad industrial and corporate corridors.'
  },
  'vatva-gidc': {
    title: 'Vatva GIDC Industrial Hub',
    time: '10 Mins',
    dist: '4.6 km',
    role: 'B2B Enterprise Catchment',
    desc: 'One of Gujarat’s largest manufacturing and engineering clusters driving steady demand for supplier offices, banking, and medical services.'
  },
  'maninagar-station': {
    title: 'Maninagar Railway Station',
    time: '16 Mins',
    dist: '7.4 km',
    role: 'Suburban Rail Node',
    desc: 'Major southern suburban rail hub providing convenient regional employee and visitor transit access.'
  },
  'svp-airport': {
    title: 'SVP International Airport',
    time: '32 Mins',
    dist: '18.5 km',
    role: 'Domestic & Global Air Hub',
    desc: 'Direct arterial connectivity for visiting executives, clinical specialists, and interstate business partners.'
  }
};

// ---------------------------------------------------------------------------
// Application Bootstrap
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroEl = document.getElementById('hero-spatial');
  const stageEl = document.getElementById('spatial-stage');
  const posterEl = document.getElementById('spatial-poster');
  const mobileParallaxRig = document.getElementById('mobile-parallax-rig');
  const webglCanvas = document.getElementById('spatial-tower-canvas');
  const fallbackCanvas = document.getElementById('spatial-fallback-canvas');

  let activePhase = 1;
  let activeUnitDrawer = UNIT_CARDS_CATALOG[0];
  let exitDrawerTriggered = false;
  let catFilter = 'all';
  let sizeFilter = 'all';
  let searchQuery = '';

  const stagingBadge = document.getElementById('staging-badge');
  if (stagingBadge && !VERIDIAN_CONFIG.STAGING_MODE) {
    stagingBadge.hidden = true;
  }

  // 1. Initialize Hybrid 3D Fly-Through Engine -------------------------------
  const spatialEngine = createSpatialEngine({
    showcaseEl: heroEl,
    stageEl,
    posterEl,
    mobileParallaxRig,
    webglCanvas,
    fallbackCanvas,
    callouts: {
      retail: document.getElementById('callout-retail-frontage'),
      parking: document.getElementById('callout-parking-bays')
    },
    onEngineModeReady: (mode) => {
      const modeLabel = document.getElementById('engine-mode-label');
      if (modeLabel) {
        modeLabel.textContent =
          mode === 'webgl-3d'
            ? 'WebGL 3D Fly-Through • Drag Orbit'
            : '2.5D Perspective Engine';
      }
    }
  });

  // 2. Lenis + GSAP Unified Smooth Scroll & Top Progress Bar -----------------
  let lenis = null;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const scrollProgressBar = document.getElementById('scroll-progress-bar');

  if (hasGSAP) {
    if (window.ScrollToPlugin) {
      window.gsap.registerPlugin(window.ScrollTrigger, window.ScrollToPlugin);
    } else {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }
  }

  function updateGlobalScrollProgress() {
    if (!scrollProgressBar) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    scrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  if (!prefersReducedMotion && typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      lerp: 0.08,
      duration: 1.35,
      smoothWheel: true
    });

    lenis.on('scroll', () => {
      if (hasGSAP) window.ScrollTrigger.update();
      updateGlobalScrollProgress();
    });

    if (hasGSAP) {
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    window.addEventListener('scroll', updateGlobalScrollProgress, { passive: true });
  }

  // 2B. Ultra-Luxury Architectural Pre-Loader (#luxury-preloader) ------------
  (function initLuxuryPreloader() {
    const preloaderEl = document.getElementById('luxury-preloader');
    if (!preloaderEl) return;

    if (prefersReducedMotion) {
      preloaderEl.style.display = 'none';
      preloaderEl.style.pointerEvents = 'none';
      document.body.classList.remove('is-preloading');
      return;
    }

    const innerEl = preloaderEl.querySelector('.preloader-inner');
    const strokeEls = preloaderEl.querySelectorAll('.preloader-stroke');
    const fillEl = document.getElementById('preloader-progress-fill');
    const counterEl = document.getElementById('preloader-counter');
    const trackEl = preloaderEl.querySelector('.preloader-track');

    document.body.classList.add('is-preloading');
    if (lenis) lenis.stop();

    strokeEls.forEach((el) => {
      if (typeof el.getTotalLength === 'function') {
        const len = Math.ceil(el.getTotalLength());
        el.style.strokeDasharray = `${len}`;
        el.style.strokeDashoffset = `${len}`;
      }
    });

    const setProgressUI = (pct) => {
      const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
      const label = `${String(clampedPct).padStart(2, '0')}%`;
      if (counterEl) counterEl.textContent = label;
      if (fillEl) fillEl.style.width = `${clampedPct}%`;
      if (trackEl) trackEl.setAttribute('aria-valuenow', String(clampedPct));
    };

    const progressState = { value: 0 };
    let introReady = false;
    let pageReady = document.readyState === 'complete';
    let exitStarted = false;
    let failsafeTimer = null;

    const unlockAfterExit = () => {
      preloaderEl.style.display = 'none';
      preloaderEl.style.pointerEvents = 'none';
      document.body.classList.remove('is-preloading');
      if (lenis) lenis.start();
      if (hasGSAP) window.ScrollTrigger.refresh();
    };

    const startShutterExit = () => {
      if (exitStarted) return;
      exitStarted = true;
      if (failsafeTimer) clearTimeout(failsafeTimer);

      if (hasGSAP) {
        const exitTl = window.gsap.timeline({ onComplete: unlockAfterExit });
        exitTl.to(progressState, {
          value: 100,
          duration: 0.16,
          ease: 'power2.out',
          onUpdate: () => setProgressUI(progressState.value)
        });
        if (innerEl) {
          exitTl.to(innerEl, {
            opacity: 0,
            y: -18,
            duration: 0.4,
            ease: 'power2.in'
          }, '-=0.04');
        }
        exitTl.to(preloaderEl, {
          yPercent: -100,
          duration: 0.95,
          ease: 'power4.inOut'
        }, '-=0.2');
      } else {
        setProgressUI(100);
        preloaderEl.style.transition = 'transform 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease';
        preloaderEl.style.transform = 'translateY(-100%)';
        preloaderEl.style.opacity = '0';
        setTimeout(unlockAfterExit, 760);
      }
    };

    const maybeTriggerExit = () => {
      if (introReady && pageReady) {
        startShutterExit();
      }
    };

    // Strict 2.0s maximum failsafe so slow connections never stall
    failsafeTimer = setTimeout(startShutterExit, 2000);

    if (hasGSAP) {
      window.gsap.to(strokeEls, {
        strokeDashoffset: 0,
        duration: 0.82,
        stagger: 0.06,
        ease: 'power2.out'
      });

      window.gsap.to(progressState, {
        value: 88,
        duration: 0.85,
        ease: 'power2.out',
        onUpdate: () => setProgressUI(progressState.value),
        onComplete: () => {
          introReady = true;
          maybeTriggerExit();
        }
      });
    } else {
      strokeEls.forEach((el) => {
        el.style.strokeDashoffset = '0';
      });
      setProgressUI(88);
      introReady = true;
      maybeTriggerExit();
    }

    if (!pageReady) {
      window.addEventListener(
        'load',
        () => {
          pageReady = true;
          maybeTriggerExit();
        },
        { once: true }
      );
    }
  })();

  function smoothScrollToTarget(targetOrY, offset = -84) {
    const targetEl = typeof targetOrY === 'string' ? document.querySelector(targetOrY) : targetOrY;
    if (!targetEl && typeof targetOrY !== 'number') return;

    if (lenis) {
      lenis.scrollTo(targetEl || targetOrY, {
        offset: typeof targetOrY === 'number' ? 0 : offset,
        duration: 1.35,
        easing: (t) => 1 - Math.pow(1 - t, 3)
      });
    } else if (hasGSAP && window.ScrollToPlugin) {
      window.gsap.to(window, {
        duration: 1.35,
        scrollTo: {
          y: targetEl || targetOrY,
          offsetY: typeof targetOrY === 'number' ? 0 : Math.abs(offset)
        },
        ease: 'power3.out'
      });
    } else if (typeof targetOrY === 'number') {
      window.scrollTo({ top: targetOrY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    } else {
      targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }

  // Smooth anchor interception across navbar, hero CTA & sticky HUD
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const customOffset = href === '#hero-spatial' ? 0 : -84;
        smoothScrollToTarget(target, customOffset);
      }
    });
  });

  // 3. Magnetic Architectural Crosshair Cursor (Desktop Fine Pointer) --------
  const cursorEl = document.getElementById('architectural-cursor');
  const cursorLabelEl = document.getElementById('arch-cursor-label');
  if (
    cursorEl &&
    !prefersReducedMotion &&
    window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches
  ) {
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;

    window.addEventListener('pointermove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      cursorEl.classList.add('is-visible');

      const interactive = e.target.closest('a, button, input, select, .space-card, .slide-card, .map-landmark-node, #spatial-tower-canvas');
      cursorEl.classList.toggle('is-hovering', !!interactive);

      const labelHost = e.target.closest('[data-cursor-label]');
      if (labelHost && cursorLabelEl) {
        cursorLabelEl.textContent = labelHost.dataset.cursorLabel;
        cursorEl.classList.add('has-label');
      } else {
        cursorEl.classList.remove('has-label');
      }
    });

    document.addEventListener('mouseleave', () => cursorEl.classList.remove('is-visible'));

    const tickCursor = () => {
      curX += (targetX - curX) * 0.15;
      curY += (targetY - curY) * 0.15;
      cursorEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      requestAnimationFrame(tickCursor);
    };
    requestAnimationFrame(tickCursor);
  }

  // 4. Pinned 300vh Hero ScrollTrigger & Camera Phase Switcher ---------------
  const siteHeader = document.getElementById('site-header');
  const stickyHud = document.getElementById('sticky-hud');
  const hudViewingText = document.getElementById('hud-viewing-text');
  let heroScrollTrigger = null;

  function updateHudContext(text) {
    if (hudViewingText) hudViewingText.textContent = text;
  }

  function setHeroPhase(phase) {
    if (activePhase === phase) return;
    activePhase = phase;
    document.querySelectorAll('.spatial-chapter').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.chapter) === phase);
    });
    document.querySelectorAll('.chapter-jump-btn').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.jumpPhase) === phase);
    });
  }

  function jumpToHeroPhase(phase) {
    if (heroScrollTrigger && !prefersReducedMotion) {
      const fracMap = { 1: 0.02, 2: 0.42, 3: 0.78 };
      const targetY =
        heroScrollTrigger.start +
        (heroScrollTrigger.end - heroScrollTrigger.start) * (fracMap[phase] || 0);
      smoothScrollToTarget(targetY, 0);
    } else {
      setHeroPhase(phase);
    }
  }

  if (hasGSAP && !prefersReducedMotion) {
    heroScrollTrigger = window.ScrollTrigger.create({
      trigger: '#hero-spatial',
      start: 'top top',
      end: '+=250%',
      pin: true,
      scrub: SPATIAL_CONFIG.CAMERA_SCRUB_SPEED,
      anticipatePin: 1,
      onUpdate: (self) => {
        const p = self.progress;
        spatialEngine.setScrollProgress(p);

        if (p < 0.32) {
          setHeroPhase(1);
        } else if (p < 0.68) {
          setHeroPhase(2);
        } else {
          setHeroPhase(3);
        }
      }
    });

    // Collapse top header into Dynamic Sticky HUD past Trust Bar
    window.ScrollTrigger.create({
      trigger: '#trust-bar',
      start: 'bottom top',
      onEnter: () => {
        siteHeader.classList.add('is-collapsed');
        stickyHud.classList.add('is-visible');
      },
      onLeaveBack: () => {
        siteHeader.classList.remove('is-collapsed');
        stickyHud.classList.remove('is-visible');
      }
    });

    const hudMarkers = [
      { sel: '#spaces-catalog', label: 'VIEWING: CURATED COMMERCIAL FLOORPLATES' },
      { sel: '#specifications', label: 'VIEWING: TECHNICAL SPECIFICATIONS • 259 UNITS' },
      { sel: '#roi-ledger', label: 'VIEWING: COMMERCIAL ROI & EMI LEDGER' },
      { sel: '#connectivity', label: 'VIEWING: NAROL–ASLALI TRANSIT CORRIDOR' },
      { sel: '#advisory-desk', label: 'DIRECT DEVELOPER DESK • 2-HR CALLBACK SLA' }
    ];
    for (const marker of hudMarkers) {
      window.ScrollTrigger.create({
        trigger: marker.sel,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => updateHudContext(marker.label),
        onEnterBack: () => updateHudContext(marker.label)
      });
    }
  } else {
    window.addEventListener('scroll', () => {
      const trustRect = document.getElementById('trust-bar').getBoundingClientRect();
      const pastHero = trustRect.bottom < 0;
      siteHeader.classList.toggle('is-collapsed', pastHero);
      stickyHud.classList.toggle('is-visible', pastHero);
    }, { passive: true });
  }

  document.querySelectorAll('.chapter-jump-btn').forEach((btn) => {
    btn.addEventListener('click', () => jumpToHeroPhase(Number(btn.dataset.jumpPhase)));
  });

  document.getElementById('flythrough-sweep-btn')?.addEventListener('click', () => {
    jumpToHeroPhase(2);
  });

  document.getElementById('hud-download-pdf')?.addEventListener('click', () => {
    const notesField = document.getElementById('lead-notes');
    if (notesField && !notesField.value.includes('Floorplan PDF')) {
      notesField.value = `Requesting complete 259-Unit Floorplan PDF & Cost Sheet (Shortlisted: Unit ${activeUnitDrawer.id} — ${activeUnitDrawer.title}).`;
    }
    smoothScrollToTarget('#advisory-desk');
    setTimeout(() => document.getElementById('lead-name')?.focus(), 650);
  });

  // Phase 2 Zone Cards (Hero category pills are intentionally non-clickable)
  function highlightZoneCard(zoneId) {
    document.querySelectorAll('.zone-card').forEach((card) => {
      card.classList.toggle('is-highlighted', card.dataset.zone === zoneId);
    });
  }

  document.querySelectorAll('.zone-card').forEach((card) => {
    card.addEventListener('click', () => {
      const zoneId = card.dataset.zone;
      highlightZoneCard(zoneId);
      spatialEngine.focusZone(zoneId);
    });
  });

  // Real-Time Sun / Moon Lighting Slider (0 = Light Daylight, 100 = Dark Night)
  const lightingSlider = document.getElementById('lighting-slider');
  const sunIconEl = document.getElementById('lighting-sun-icon');
  const moonIconEl = document.getElementById('lighting-moon-icon');
  const sunReadout = document.getElementById('sunpath-time-readout');

  function formatSolarTime(pct) {
    const totalMins = Math.round(480 + (pct / 100) * 750);
    const hrs24 = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const ampm = hrs24 >= 12 ? 'PM' : 'AM';
    const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
    return `${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
  }

  function applyHeroLighting(value) {
    const clamped = Math.max(0, Math.min(100, Number(value)));
    const isDaylight = clamped < 50;
    const timeStr = formatSolarTime(clamped);

    if (heroEl) {
      heroEl.classList.toggle('is-daylight', isDaylight);
    }
    document.body.classList.toggle('hero-daylight-active', isDaylight);

    if (sunIconEl) sunIconEl.classList.toggle('is-active-sun', isDaylight);
    if (moonIconEl) moonIconEl.classList.toggle('is-active-moon', !isDaylight);

    if (sunReadout) sunReadout.textContent = timeStr;
    if (lightingSlider) {
      lightingSlider.setAttribute(
        'aria-valuetext',
        `${timeStr} ${isDaylight ? 'Daylight Scene' : 'Night Illumination'}`
      );
    }

    spatialEngine.setSunProgress(clamped);
  }

  global.applyHeroLighting = applyHeroLighting;

  if (lightingSlider) {
    const handleSlider = () => applyHeroLighting(lightingSlider.value);
    lightingSlider.addEventListener('input', handleSlider);
    lightingSlider.addEventListener('change', handleSlider);
    applyHeroLighting(lightingSlider.value);
  }

  document.getElementById('reset-camera-btn')?.addEventListener('click', () => {
    spatialEngine.resetCamera();
  });

  // 5. Curated Commercial Spaces Search & Filter Catalog (#spaces-catalog) ---
  const spacesGrid = document.getElementById('spaces-cards-grid');
  const resultsCountEl = document.getElementById('catalog-results-count');
  const emptyStateEl = document.getElementById('catalog-empty-state');
  const searchInputEl = document.getElementById('space-search-input');

  function createIsometricCardSVG(unit) {
    const accent = unit.status === 'Last 2 Units' ? '#D96B27' : '#C6A87C';
    const widthScale = unit.areaSqFt >= 1000 ? 1.15 : unit.areaSqFt >= 500 ? 1.0 : 0.85;
    const tx = (1 - widthScale) * 100;
    return `
      <svg class="space-card-iso-svg" viewBox="0 0 210 120" aria-hidden="true">
        <g transform="translate(${tx.toFixed(1)}, 0) scale(${widthScale}, 1)">
          <polygon points="35,76 105,38 175,76 105,110" fill="rgba(198,168,124,0.09)" stroke="${accent}" stroke-width="1.3" />
          <polygon points="35,76 35,44 105,8 105,38" fill="rgba(255,255,255,0.03)" stroke="rgba(247,245,240,0.28)" stroke-width="1" />
          <polygon points="105,38 105,8 175,44 175,76" fill="rgba(198,168,124,0.05)" stroke="rgba(247,245,240,0.28)" stroke-width="1" />
          <polygon points="75,92 125,66 135,71 85,97" fill="#D96B27" />
        </g>
        <text x="105" y="23" fill="#C6A87C" font-family="JetBrains Mono" font-size="9" text-anchor="middle">${unit.areaSqFt.toLocaleString('en-IN')} SQ.FT. BAY</text>
      </svg>
    `;
  }

  function renderCatalogCards() {
    if (!spacesGrid) return;
    const q = searchQuery.trim().toLowerCase();

    const filtered = UNIT_CARDS_CATALOG.filter((u) => {
      if (catFilter !== 'all' && u.category !== catFilter) return false;
      if (sizeFilter !== 'all' && u.sizeBand !== sizeFilter) return false;
      if (!q) return true;
      const haystack = `${u.id} ${u.title} ${u.areaSqFt} ${u.level} ${u.facing} ${u.useCase} ${u.categoryLabel}`.toLowerCase();
      return haystack.includes(q);
    });

    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${filtered.length} of ${UNIT_CARDS_CATALOG.length} Featured Spaces`;
    }

    spacesGrid.innerHTML = '';
    if (emptyStateEl) {
      emptyStateEl.hidden = filtered.length > 0;
    }

    for (const unit of filtered) {
      const card = document.createElement('article');
      card.className = 'space-card';
      card.dataset.cursorLabel = 'INSPECT';
      const statusCls = unit.status === 'Available' ? 'space-card-status--available' : 'space-card-status--limited';

      card.innerHTML = `
        <div class="space-card-preview">
          <span class="space-card-level-tag">${unit.level.split('•')[0].trim().toUpperCase()}</span>
          <span class="space-card-status ${statusCls}">${unit.status}</span>
          ${createIsometricCardSVG(unit)}
        </div>
        <div class="space-card-body">
          <span class="space-card-code">UNIT ${unit.id} • ${unit.categoryLabel.toUpperCase()}</span>
          <h3 class="space-card-title">${unit.title}</h3>
          <div class="space-card-specs">
            <div>
              <span class="space-spec-label">Built-Up Area</span>
              <span class="space-spec-val mono">${unit.areaSqFt.toLocaleString('en-IN')} Sq.Ft.</span>
            </div>
            <div>
              <span class="space-spec-label">Facing</span>
              <span class="space-spec-val">${unit.facing}</span>
            </div>
            <div>
              <span class="space-spec-label">Primary Fit</span>
              <span class="space-spec-val">${unit.useCase.split(',')[0]}</span>
            </div>
            <div>
              <span class="space-spec-label">Starting Outlay</span>
              <span class="space-spec-val mono" style="color: var(--accent-brass);">${unit.price}</span>
            </div>
          </div>
          <div class="space-card-actions">
            <button type="button" class="btn btn--primary btn--sm" data-inspect-card="${unit.id}">
              Inspect 3D Floorplate
            </button>
            <button type="button" class="btn btn--whatsapp btn--sm" data-share-card="${unit.id}" aria-label="Share Unit ${unit.id} on WhatsApp">
              <i class="ti ti-brand-whatsapp" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      `;

      card.querySelector(`[data-inspect-card="${unit.id}"]`).addEventListener('click', () => {
        openFloorplateDrawer(unit.id);
      });

      card.querySelector(`[data-share-card="${unit.id}"]`).addEventListener('click', () => {
        shareUnitOnWhatsApp(unit);
      });

      spacesGrid.appendChild(card);
    }
  }

  function setCatalogCatFilter(cat) {
    catFilter = cat;
    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.catFilter === cat ? 'true' : 'false');
    });
    renderCatalogCards();
  }

  function setCatalogSizeFilter(size) {
    sizeFilter = size;
    document.querySelectorAll('[data-size-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.sizeFilter === size ? 'true' : 'false');
    });
    renderCatalogCards();
  }

  document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => setCatalogCatFilter(btn.dataset.catFilter));
  });

  document.querySelectorAll('[data-size-filter]').forEach((btn) => {
    btn.addEventListener('click', () => setCatalogSizeFilter(btn.dataset.sizeFilter));
  });

  searchInputEl?.addEventListener('input', () => {
    searchQuery = searchInputEl.value;
    renderCatalogCards();
  });

  document.getElementById('reset-catalog-filters-btn')?.addEventListener('click', () => {
    if (searchInputEl) searchInputEl.value = '';
    searchQuery = '';
    setCatalogCatFilter('all');
    setCatalogSizeFilter('all');
  });

  renderCatalogCards();

  // Slide-Over Architectural Floorplate Detail Drawer -----------------------
  const drawerEl = document.getElementById('floorplate-drawer');
  const drawerBackdrop = document.getElementById('floorplate-drawer-backdrop');
  const drawerCadStage = document.getElementById('drawer-cad-stage');
  const drawerCadSvg = document.getElementById('drawer-cad-svg');
  let drawerCadRotX = 24;
  let drawerCadRotZ = -12;

  function applyDrawerCadTransform() {
    if (drawerCadSvg) {
      drawerCadSvg.style.transform = `rotateX(${drawerCadRotX}deg) rotateZ(${drawerCadRotZ}deg)`;
    }
  }
  applyDrawerCadTransform();

  if (drawerCadStage) {
    let dragging = false;
    let cx = 0;
    let cy = 0;
    drawerCadStage.addEventListener('pointerdown', (e) => {
      dragging = true;
      cx = e.clientX;
      cy = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      cx = e.clientX;
      cy = e.clientY;
      drawerCadRotZ = (drawerCadRotZ + dx * 0.65) % 360;
      drawerCadRotX = Math.max(0, Math.min(62, drawerCadRotX - dy * 0.45));
      applyDrawerCadTransform();
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    drawerCadStage.addEventListener('dblclick', () => {
      drawerCadRotX = 24;
      drawerCadRotZ = -12;
      applyDrawerCadTransform();
    });
  }

  function openFloorplateDrawer(unitId) {
    const unit = UNIT_CARDS_CATALOG.find((u) => u.id === unitId);
    if (!unit || !drawerEl) return;
    activeUnitDrawer = unit;

    document.getElementById('drawer-unit-code').textContent = `UNIT ${unit.id} • ${unit.status.toUpperCase()}`;
    document.getElementById('drawer-unit-title').textContent = unit.title;
    document.getElementById('drawer-cad-frontage').textContent = unit.frontage;
    document.getElementById('drawer-cad-area').textContent = `${unit.areaSqFt.toLocaleString('en-IN')} SQ.FT.`;
    document.getElementById('drawer-area-detail').textContent = `${unit.areaSqFt.toLocaleString('en-IN')} Sq.Ft.`;
    document.getElementById('drawer-floor-detail').textContent = unit.level;
    document.getElementById('drawer-facing-detail').textContent = unit.facing;
    document.getElementById('drawer-price-detail').textContent = unit.price;
    document.getElementById('drawer-summary-copy').textContent = unit.summary;

    drawerBackdrop.hidden = false;
    drawerEl.classList.add('is-open');
    drawerEl.setAttribute('aria-hidden', 'false');
    lenis?.stop();
  }

  function closeFloorplateDrawer() {
    if (!drawerEl) return;
    drawerEl.classList.remove('is-open');
    drawerEl.setAttribute('aria-hidden', 'true');
    drawerBackdrop.hidden = true;
    lenis?.start();
  }

  document.getElementById('close-floorplate-drawer-btn')?.addEventListener('click', closeFloorplateDrawer);
  drawerBackdrop?.addEventListener('click', closeFloorplateDrawer);

  document.getElementById('drawer-whatsapp-btn')?.addEventListener('click', () => {
    shareUnitOnWhatsApp(activeUnitDrawer);
  });

  document.getElementById('drawer-book-btn')?.addEventListener('click', () => {
    const leadConfigEl = document.getElementById('lead-config');
    const leadNotesEl = document.getElementById('lead-notes');
    if (leadConfigEl) leadConfigEl.value = activeUnitDrawer.configMatch;
    if (leadNotesEl) {
      leadNotesEl.value = `Interested in Unit ${activeUnitDrawer.id} (${activeUnitDrawer.title} — ${activeUnitDrawer.areaSqFt} Sq.Ft., ${activeUnitDrawer.facing}).`;
    }
    closeFloorplateDrawer();
    smoothScrollToTarget('#advisory-desk');
    setTimeout(() => document.getElementById('lead-name')?.focus(), 700);
  });

  document.querySelectorAll('[data-open-unit-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => openFloorplateDrawer(btn.dataset.openUnitDrawer));
  });

  // 6. Horizontal Pinned Architectural Showcase Slider (#lifestyle-slider) ----
  const sliderTrack = document.getElementById('slider-track');
  const sliderViewport = document.querySelector('.slider-viewport');
  const sliderCounter = document.getElementById('slider-counter');
  const sliderProgressFill = document.getElementById('slider-progress-fill');
  const totalSlides = document.querySelectorAll('.slide-card').length;
  let sliderScrollTrigger = null;
  let currentSlideIdx = 0;

  function updateSliderUI(idx) {
    currentSlideIdx = Math.max(0, Math.min(totalSlides - 1, idx));
    if (sliderCounter) {
      sliderCounter.textContent = `${String(currentSlideIdx + 1).padStart(2, '0')} — ${String(totalSlides).padStart(2, '0')}`;
    }
    if (sliderProgressFill) {
      sliderProgressFill.style.width = `${(((currentSlideIdx + 1) / totalSlides) * 100).toFixed(1)}%`;
    }
  }

  if (hasGSAP && !prefersReducedMotion && sliderTrack && window.innerWidth >= 1024) {
    const getMaxScrollX = () => Math.max(0, sliderTrack.scrollWidth - sliderViewport.clientWidth);

    sliderScrollTrigger = window.gsap.to(sliderTrack, {
      x: () => -getMaxScrollX(),
      ease: 'none',
      scrollTrigger: {
        trigger: '#lifestyle-slider',
        pin: '#slider-pin-wrap',
        scrub: 1,
        invalidateOnRefresh: true,
        end: () => `+=${Math.max(900, getMaxScrollX())}`,
        onEnter: () => updateHudContext('VIEWING: ARCHITECTURAL EXPERIENCE GALLERY'),
        onEnterBack: () => updateHudContext('VIEWING: ARCHITECTURAL EXPERIENCE GALLERY'),
        onUpdate: (self) => {
          const idx = Math.round(self.progress * (totalSlides - 1));
          updateSliderUI(idx);
          if (sliderProgressFill) {
            sliderProgressFill.style.width = `${Math.max(16.66, self.progress * 100).toFixed(1)}%`;
          }
        }
      }
    }).scrollTrigger;
  } else if (sliderViewport) {
    sliderViewport.addEventListener('scroll', () => {
      const maxX = Math.max(1, sliderViewport.scrollWidth - sliderViewport.clientWidth);
      const idx = Math.round((sliderViewport.scrollLeft / maxX) * (totalSlides - 1));
      updateSliderUI(idx);
    }, { passive: true });
  }

  function stepSlider(dir) {
    const nextIdx = Math.max(0, Math.min(totalSlides - 1, currentSlideIdx + dir));
    if (sliderScrollTrigger && !prefersReducedMotion) {
      const frac = nextIdx / (totalSlides - 1);
      const targetY =
        sliderScrollTrigger.start +
        (sliderScrollTrigger.end - sliderScrollTrigger.start) * frac;
      smoothScrollToTarget(targetY, 0);
    } else if (sliderViewport) {
      const slideCard = document.querySelectorAll('.slide-card')[nextIdx];
      sliderViewport.scrollTo({
        left: slideCard ? slideCard.offsetLeft - 16 : 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
      updateSliderUI(nextIdx);
    }
  }

  document.getElementById('slider-prev-btn')?.addEventListener('click', () => stepSlider(-1));
  document.getElementById('slider-next-btn')?.addEventListener('click', () => stepSlider(1));

  // 7. Choreographed Scroll Reveals (ScrollTrigger.batch) --------------------
  if (hasGSAP && !prefersReducedMotion) {
    const revealEls = document.querySelectorAll('.reveal-item');
    window.gsap.set(revealEls, { opacity: 0, y: 40 });
    window.ScrollTrigger.batch(revealEls, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        window.gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.08,
          clearProps: 'transform'
        });
      }
    });
  }

  // 8. Buttery Animated FAQ Accordion (#faq) ---------------------------------
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      if (!item) return;
      const willOpen = !item.classList.contains('is-open');

      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

      setTimeout(() => {
        lenis?.resize();
        if (hasGSAP) window.ScrollTrigger.refresh();
      }, 460);
    });
  });

  // 9. WhatsApp Share Utilities ----------------------------------------------
  function openWhatsAppShare(message) {
    const url = `https://wa.me/${VERIDIAN_CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function shareUnitOnWhatsApp(unit) {
    const msg =
      `*VERIDIAN SQUARE — Shortlisted Commercial Unit Dossier*\n` +
      `Unit: ${unit.id} — ${unit.title}\n` +
      `Area: ${unit.areaSqFt.toLocaleString('en-IN')} Sq.Ft.\n` +
      `Level: ${unit.level}\n` +
      `Facing: ${unit.facing}\n` +
      `Status: ${unit.status} | Starting Outlay: ${unit.price}\n` +
      `Location: Narol–Aslali Highway Corridor, Ahmedabad (Target Possession: Dec 2027)`;
    openWhatsAppShare(msg);
  }

  document.getElementById('direct-whatsapp-desk-btn')?.addEventListener('click', () => {
    const msg =
      `Hello Veridian Lifespaces LLP Advisory Desk, I would like the floorplan brochure & availability for Veridian Square (Unit interest: ${activeUnitDrawer.id}).`;
    openWhatsAppShare(msg);
  });

  document.getElementById('exit-whatsapp-btn')?.addEventListener('click', () => {
    const msg =
      `Hello Veridian Lifespaces LLP, please share the complete 259-Unit Floorplate & Construction-Linked Payment Schedule PDF for Veridian Square.`;
    openWhatsAppShare(msg);
    closeExitDrawer();
  });

  // 10. Interactive ROI, EMI & Rental Yield Ledger ---------------------------
  let roiRatePerSqFt = 11500;
  const areaSlider = document.getElementById('calc-area');
  const downSlider = document.getElementById('calc-downpayment');
  const rentSlider = document.getElementById('calc-rent');

  function formatINRCompact(rupees) {
    if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2)} Cr`;
    return `₹${(rupees / 100000).toFixed(2)} L`;
  }

  function formatINRWhole(rupees) {
    return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
  }

  function recalcLedger() {
    const area = Number(areaSlider.value);
    const downPct = Number(downSlider.value);
    const rentPerSqFt = Number(rentSlider.value);

    document.getElementById('calc-area-val').textContent = `${area.toLocaleString('en-IN')} sq.ft.`;
    document.getElementById('calc-downpayment-val').textContent = `${downPct}%`;
    document.getElementById('calc-rent-val').textContent = `₹${rentPerSqFt} / sq.ft.`;

    const totalPrice = area * roiRatePerSqFt;
    const equity = totalPrice * (downPct / 100);
    const loanPrincipal = totalPrice - equity;

    const monthlyRate = 0.09 / 12;
    const months = 144;
    const factor = Math.pow(1 + monthlyRate, months);
    const emi = (loanPrincipal * monthlyRate * factor) / (factor - 1);

    const monthlyRent = area * rentPerSqFt;
    const grossYield = ((monthlyRent * 12) / totalPrice) * 100;

    document.getElementById('out-total-price').textContent =
      totalPrice >= 10000000
        ? `₹${(totalPrice / 10000000).toFixed(2)} Crores`
        : `₹${(totalPrice / 100000).toFixed(2)} Lakhs`;
    document.getElementById('out-emi').textContent = `${formatINRWhole(emi)} / mo`;
    document.getElementById('out-yield').textContent = `${grossYield.toFixed(2)}% p.a.`;
    document.getElementById('out-monthly-rent').textContent = `${formatINRWhole(monthlyRent)} / mo`;
    document.getElementById('out-equity').textContent = formatINRCompact(equity);

    document.getElementById('clp-10').textContent = formatINRCompact(totalPrice * 0.1);
    document.getElementById('clp-20').textContent = formatINRCompact(totalPrice * 0.2);
    document.getElementById('clp-40').textContent = formatINRCompact(totalPrice * 0.4);
    document.getElementById('clp-facade').textContent = formatINRCompact(totalPrice * 0.2);
    document.getElementById('clp-poss').textContent = formatINRCompact(totalPrice * 0.1);
  }

  document.querySelectorAll('.roi-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.roi-tab').forEach((t) => {
        t.setAttribute('aria-pressed', t === tab ? 'true' : 'false');
      });
      roiRatePerSqFt = Number(tab.dataset.rate);
      const cat = tab.dataset.roiCat;
      rentSlider.value = cat === 'retail' ? 70 : cat === 'medical' ? 55 : 45;
      recalcLedger();
    });
  });

  document.querySelectorAll('.preset-chip[data-area-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      areaSlider.value = chip.dataset.areaPreset;
      recalcLedger();
    });
  });

  [areaSlider, downSlider, rentSlider].forEach((el) => {
    el?.addEventListener('input', recalcLedger);
  });

  document.getElementById('attach-roi-btn')?.addEventListener('click', () => {
    const area = areaSlider.value;
    const total = document.getElementById('out-total-price').textContent;
    const yieldTxt = document.getElementById('out-yield').textContent;
    const emiTxt = document.getElementById('out-emi').textContent;
    const notesField = document.getElementById('lead-notes');
    if (notesField) {
      notesField.value = `Feasibility Model: ${area} sq.ft. unit | Est. Outlay ${total} | Est. EMI ${emiTxt} | Modeled Gross Yield ${yieldTxt}.`;
    }
    smoothScrollToTarget('#advisory-desk');
    setTimeout(() => document.getElementById('lead-name')?.focus(), 700);
  });

  recalcLedger();

  // 11. Self-Drawing Arterial Connectivity Map & Two-Way Hover Sync ----------
  const routePaths = Array.from(document.querySelectorAll('.arterial-route-path'));
  const landmarkNodes = Array.from(document.querySelectorAll('.map-landmark-node'));
  const routeGroups = Array.from(document.querySelectorAll('.route-group'));
  const corridorCards = Array.from(document.querySelectorAll('.landmark-corridor-card'));
  const flowPulses = Array.from(document.querySelectorAll('.route-flow-pulse'));
  const radarRings = Array.from(document.querySelectorAll('.map-radar-ring'));
  const hubPulseRing = document.getElementById('hub-pulse-ring');

  routePaths.forEach((path) => {
    const len = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 260;
    path.dataset.totalLength = String(len);
    if (!prefersReducedMotion && hasGSAP) {
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
    } else {
      path.style.strokeDashoffset = '0';
    }
  });

  if (hasGSAP && !prefersReducedMotion && routePaths.length) {
    window.gsap.set(landmarkNodes, { opacity: 0, scale: 0.7, transformOrigin: '0px 0px' });
    window.gsap.set(flowPulses, { opacity: 0 });
    window.gsap.set(radarRings, { opacity: 0 });

    const mapTl = window.gsap.timeline({
      scrollTrigger: {
        trigger: '#connectivity',
        start: 'top 72%',
        once: true
      }
    });

    // Step 1: Expand Radar Rings & Concentric Hub Pulse
    mapTl.to(radarRings, {
      opacity: 1,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power2.out'
    }, 0);

    if (hubPulseRing) {
      window.gsap.fromTo(
        hubPulseRing,
        { attr: { r: 14 }, opacity: 0.8 },
        {
          attr: { r: 30 },
          opacity: 0,
          duration: 2.0,
          repeat: -1,
          ease: 'power1.out'
        }
      );
    }

    // Step 2 & 3: Staggered Arterial Stroke-Draw + Synchronized Landmark Pop-In
    routePaths.forEach((path, idx) => {
      const routeKey = path.dataset.route;
      const startTime = 0.25 + idx * 0.22;
      const matchingNode = document.querySelector(`.map-landmark-node[data-route="${routeKey}"]`);

      mapTl.to(path, {
        strokeDashoffset: 0,
        duration: 1.25,
        ease: 'power2.inOut'
      }, startTime);

      if (matchingNode) {
        mapTl.to(matchingNode, {
          opacity: 1,
          scale: 1,
          duration: 0.45,
          ease: 'back.out(1.7)'
        }, startTime + 1.0);
      }
    });

    // Step 4: Continuous Directional Transit Flow Pulses
    const finishTime = 0.25 + (routePaths.length - 1) * 0.22 + 1.25;
    mapTl.to(flowPulses, {
      opacity: 0.85,
      duration: 0.45,
      onComplete: () => {
        window.gsap.to(flowPulses, {
          strokeDashoffset: -40,
          duration: 1.8,
          repeat: -1,
          ease: 'none'
        });
      }
    }, finishTime);
  } else {
    landmarkNodes.forEach((n) => {
      n.style.opacity = '1';
    });
    flowPulses.forEach((f) => {
      f.style.opacity = '0.7';
    });
  }

  function highlightRoute(routeKey) {
    routeGroups.forEach((rg) => {
      const match = rg.dataset.route === routeKey;
      rg.classList.toggle('is-highlighted-route', match);
      rg.classList.toggle('is-dimmed-route', !match);
    });
    landmarkNodes.forEach((node) => {
      const match = node.dataset.route === routeKey;
      node.classList.toggle('is-highlighted-route', match);
      node.classList.toggle('is-dimmed-route', !match);
    });
    corridorCards.forEach((card) => {
      card.classList.toggle('is-highlighted-route', card.dataset.route === routeKey);
    });
  }

  function clearRouteHighlights() {
    routeGroups.forEach((rg) => rg.classList.remove('is-highlighted-route', 'is-dimmed-route'));
    landmarkNodes.forEach((node) => node.classList.remove('is-highlighted-route', 'is-dimmed-route'));
    corridorCards.forEach((card) => card.classList.remove('is-highlighted-route'));
  }

  function selectTransitNode(routeKey) {
    const info = TRANSIT_NODES[routeKey];
    if (!info) return;

    corridorCards.forEach((card) => {
      const active = card.dataset.route === routeKey;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.getElementById('transit-detail-title').textContent = info.title;
    document.getElementById('transit-detail-time').textContent = info.time;
    document.getElementById('transit-detail-dist').textContent = info.dist;
    document.getElementById('transit-detail-role').textContent = info.role;
    document.getElementById('transit-detail-desc').textContent = info.desc;
  }

  [...landmarkNodes, ...corridorCards].forEach((el) => {
    const routeKey = el.dataset.route;
    el.addEventListener('mouseenter', () => highlightRoute(routeKey));
    el.addEventListener('mouseleave', clearRouteHighlights);
    el.addEventListener('focus', () => highlightRoute(routeKey));
    el.addEventListener('blur', clearRouteHighlights);
    el.addEventListener('click', () => selectTransitNode(routeKey));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectTransitNode(routeKey);
      }
    });
  });

  // 12. Cloudflare Turnstile & DPDP Lead Intake Form (Zero localStorage) -----
  if (VERIDIAN_CONFIG.TURNSTILE_SITE_KEY) {
    const slot = document.getElementById('turnstile-container');
    if (slot) {
      slot.innerHTML = `<div class="cf-turnstile" data-sitekey="${VERIDIAN_CONFIG.TURNSTILE_SITE_KEY}"></div>`;
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }
  }

  const leadForm = document.getElementById('lead-inquiry-form');
  const feedbackEl = document.getElementById('form-feedback');

  leadForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedbackEl.hidden = true;
    feedbackEl.className = 'form-feedback';

    const gotcha = leadForm.querySelector('input[name="_gotcha"]')?.value.trim();
    if (gotcha) {
      leadForm.reset();
      return;
    }

    const nameInput = document.getElementById('lead-name');
    const phoneInput = document.getElementById('lead-phone');
    const consentInput = document.getElementById('dpdp-consent');

    if (!nameInput.checkValidity() || !phoneInput.checkValidity()) {
      feedbackEl.textContent = 'Please provide your full name and a valid 10–15 digit mobile/WhatsApp number.';
      feedbackEl.classList.add('is-error');
      feedbackEl.hidden = false;
      return;
    }

    if (!consentInput.checked) {
      feedbackEl.textContent = 'Please check the DPDP consent notice so our Advisory Desk may contact you.';
      feedbackEl.classList.add('is-error');
      feedbackEl.hidden = false;
      consentInput.focus();
      return;
    }

    const submitBtn = document.getElementById('lead-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting Request...';

    const cfTokenField = leadForm.querySelector('input[name="cf-turnstile-response"]');
    const turnstileToken = cfTokenField ? cfTokenField.value : null;

    const payload = {
      project: 'Veridian Square — South Corridor Business Park',
      developer: 'Veridian Lifespaces LLP',
      name: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      organization: document.getElementById('lead-company').value.trim(),
      configuration: document.getElementById('lead-config').value,
      shortlistedUnit: activeUnitDrawer.id,
      notes: document.getElementById('lead-notes').value.trim(),
      dpdpConsentGiven: true,
      consentTimestamp: new Date().toISOString(),
      turnstileToken
    };

    try {
      const isPlaceholderWebhook = VERIDIAN_CONFIG.GOOGLE_SHEETS_WEBHOOK_URL.includes('REPLACE_WITH');
      if (!isPlaceholderWebhook) {
        await fetch(VERIDIAN_CONFIG.GOOGLE_SHEETS_WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      feedbackEl.textContent = isPlaceholderWebhook
        ? 'Request validated (Staging Preview Mode). Our Direct Developer Desk operates on a 2-hour callback SLA once your live webhook URL is connected.'
        : 'Thank you. Your site visit & dossier request has been logged with Veridian Lifespaces LLP (2-Hour Callback SLA).';
      feedbackEl.classList.add('is-success');
      feedbackEl.hidden = false;
      leadForm.reset();
    } catch {
      feedbackEl.textContent = 'Network interruption prevented submission. Please reach our Advisory Desk directly via WhatsApp.';
      feedbackEl.classList.add('is-error');
      feedbackEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirm Site Visit & Request Dossier';
    }
  });

  // DPDP Policy Modal Dialog
  const policyDialog = document.getElementById('dpdp-policy-dialog');
  [document.getElementById('open-dpdp-policy-btn'), document.getElementById('footer-policy-btn')].forEach((btn) => {
    btn?.addEventListener('click', () => policyDialog?.showModal());
  });
  [document.getElementById('close-dpdp-policy-btn'), document.getElementById('dpdp-ack-btn')].forEach((btn) => {
    btn?.addEventListener('click', () => policyDialog?.close());
  });

  // Unintrusive Scroll-Aware Exit Intent Drawer
  const exitDrawer = document.getElementById('exit-drawer');
  function closeExitDrawer() {
    exitDrawer?.classList.remove('is-open');
    exitDrawer?.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('close-exit-drawer-btn')?.addEventListener('click', closeExitDrawer);
  document.getElementById('exit-form-link')?.addEventListener('click', closeExitDrawer);

  if (window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches) {
    document.addEventListener('mouseleave', (e) => {
      if (exitDrawerTriggered || e.clientY > 14) return;
      const docScrollHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (window.scrollY / docScrollHeight >= 0.35 && exitDrawer) {
        exitDrawerTriggered = true;
        exitDrawer.classList.add('is-open');
        exitDrawer.setAttribute('aria-hidden', 'false');
      }
    });
  }

  // Refresh ScrollTrigger once all DOM cards & sliders are mounted
  if (hasGSAP) {
    setTimeout(() => window.ScrollTrigger.refresh(), 120);
  }
});

  global.VERIDIAN_CONFIG = VERIDIAN_CONFIG;
  global.UNIT_CARDS_CATALOG = UNIT_CARDS_CATALOG;
})(window);
