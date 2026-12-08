# MASTER BUILD BRIEF: 3D SPATIAL COMMERCIAL REAL ESTATE WEBSITE
**Project Name (Rebranded Identity):** VERIDIAN SQUARE — South Corridor Business Park  
**Location:** Narol–Aslali Highway Corridor (Opp. Karnavati-5, Nr. Divine Life International School), Narol, Ahmedabad, Gujarat 382405  
**Project Type:** Flagship Commercial & Corporate Hub (Retail Showrooms, Corporate Offices, Food Court, Healthcare/Medical Wing & Banquet Spaces)  
**Target Domain / Staging:** `veridian-square.nandlab.in` (Staging Mode: `noindex,nofollow` + Trial Badge ON until live approval)  
**Tech Stack:** Semantic HTML5, Modern CSS3, Vanilla JavaScript (ES6+), Three.js (WebGL + Mobile Canvas Image-Sequence Fallback), GSAP + ScrollTrigger, Lenis Smooth Scroll, Tabler Icons (`@tabler/icons-webfont`). Zero React/Tailwind/Bootstrap bloat.

---

## 1. MANDATORY BRANDING & ANTI-AI-SLOP DIRECTIVES (READ FIRST)

1. **Strict Rebranding Rule (Zero Legacy Name Leakage):**
   - Do **NOT** mention "Rashmi", "Rashmi South", "Rashmi South Park", "Rashmi Engicon", "Rashmi Corporation", or "Rashmi Nirvana" anywhere in the HTML, visible copy, metadata, alt tags, JSON-LD schema, CSS class names, or code comments.
   - Present this development exclusively as **VERIDIAN SQUARE — South Corridor Business Park** (developed by *Veridian Lifespaces LLP*, Ahmedabad).
2. **Real Project Specifications to Embed Accurately (Under the New Brand Name):**
   - **Scale:** 259 Total Commercial Units across Ground + Upper Commercial Levels within a ~10,643 sq.m. mixed-use master campus.
   - **Unit Configurations:** Double-height Ground Floor Retail Showrooms (starting from 300 sq.ft., 350 sq.ft., 400 sq.ft. up to combinable 2,400+ sq.ft. floorplates) and modular Corporate Offices.
   - **Campus Zones & Amenities:** Dedicated Retail Promenade, Corporate Office Wing, Curated Food Court & Café Deck, Medical & Diagnostic Zone, Wellness & Fitness Studio, Banquet & Conference Hall, 1,200+ Covered & Open Parking Bays, High-Speed Elevators, Fire-Safety Grid, and 24/7 Access Control.
   - **Possession Timeline:** Scheduled Phased Possession targeting December 2027.
3. **Human-Crafted Architectural Aesthetic ("Zero AI Slop"):**
   - The website must look like it was crafted by an award-winning architectural digital studio (inspired by **Vinode.io** spatial exploration and **OMNIYAT / Ellington Properties** quiet luxury), **NOT** an AI-generated template.
   - **Banned Words & Patterns:** Never use generic AI filler words (*"revolutionary", "cutting-edge", "elevate your business", "unleash potential", "game-changer", "seamless synergy", "nestled in the heart of"*). Never use generic purple/neon gradients, symmetric 3-card icon grids with glowing borders, or stock-photo handshakes.
   - **Typography & 60-30-10 Color System (WCAG 2.2 AA Compliant):**
     - **Display Font:** *Cormorant Garamond* or *Instrument Serif* (editorial architectural gravitas, tight tracking `-0.02em`).
     - **Body & UI Font:** *Plus Jakarta Sans* + *JetBrains Mono* (for unit dimensions, floor levels, sq.ft. metrics, and coordinates).
     - **60% Dominant Base:** Deep Architectural Obsidian (`#0F1115`) for the 3D spatial hero & tower explorer, transitioning smoothly into Warm Limestone Ivory (`#F7F5F0`) for editorial specifications and ROI calculators.
     - **30% Structural Surface:** Matte Slate (`#1A1D24`) on dark sections and Warm Stone (`#EAE6DF`) on light sections with crisp `1px solid` hairline architectural borders.
     - **10% High-Contrast Accent (CTA Only):** Terracotta Amber (`#D96B27` — approachable, high-conversion warmth) paired with Champagne Brass (`#C6A87C`) for architectural hairlines. Verify ≥ 4.5:1 text contrast everywhere.

---

## 2. VINODE.IO-INSPIRED 3D SPATIAL ARCHITECTURE & MOBILE-SAFE PERFORMANCE

Implement a **Hybrid 3-Tier Responsive 3D Engine** that delivers spatial immersion on 4K desktops while running at a locked 60fps on mid-range Android phones and iPads without GPU crashes:

1. **Desktop & Large Monitors (`>= 1024px` with WebGL support): Real-Time Interactive Three.js Architectural Massing**
   - Build a procedural/GLB multi-wing modern glass-and-travertine commercial tower model inside `<canvas id="spatial-tower-canvas">` synced to **Lenis** + **GSAP ScrollTrigger**.
   - **Macro-to-Micro Scroll Choreography:**
     - *0%–25% Scroll (Aerial Campus Overview):* Wide 3/4 establishing camera orbit showing the Narol–Aslali Highway frontage, landscaped plaza, and dual commercial wings.
     - *25%–55% Scroll (Vertical Zoning & Floor Stack):* Camera glides down and tilts upward; interactive floorplates highlight in Champagne Brass (`#C6A87C`) showing Retail Ground Level, Medical/Wellness Podium, and Upper Corporate Floors.
     - *55%–80% Scroll (Interactive Unit & Floorplate Explorer):* Users can click directly on floors or use the HUD filter (*Ground Retail / 350 Sq.Ft. Office / Corner Showroom / Food Court*) to isolate a floorplate, inspect dimensions, natural light orientation, and live availability status (*Available / Reserved*).
   - **Interactive Day-to-Night & Sun-Path Lighting Slider:** Allow visitors to scrub time of day (`08:00 AM` Morning Sun → `02:00 PM` Peak Daylight → `08:30 PM` Illuminated Facade & Plaza Lights), dynamically updating directional sun azimuth, shadow angles, and warm interior window emissive shaders.
2. **Tablets & Mobile Devices (`< 1024px` or `navigator.hardwareConcurrency <= 4`): Scroll-Driven High-FPS Canvas Sequence / CSS 3D Depth Fallback**
   - Automatically detect mobile/low-power GPUs and switch from heavy real-time multi-pass WebGL to a lightweight **Scroll-Synced Canvas Frame Sequence / 2.5D Layered Architectural Parallax** backed by a `0ms` instant WebP poster image so Largest Contentful Paint (`LCP`) stays **≤ 2.0 seconds** and Interaction to Next Paint (`INP`) stays **≤ 150ms**.
   - Retain the **Interactive Floor & Unit Selector**, **Day/Night Lighting Toggle**, and **360° Touch Drag Floorplan Inspector** on touchscreens with smooth gesture controls.
3. **Mandatory 3D Guardrails:**
   - Cap `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
   - Use `IntersectionObserver` to **pause the `requestAnimationFrame` render loop** whenever the 3D viewport scrolls off-screen (prevents mobile battery drain and thermal throttling).
   - Support `@media (prefers-reduced-motion: reduce)` with an immediate, crisp static architectural render.
   - If loading external `.glb` assets, enforce Draco + KTX2 compression (`≤ 2.5 MB`, `≤ 60,000 triangles`).

---

## 3. HUMAN PSYCHOLOGY & HIGH-INTENT CRO ARCHITECTURE (ZERO-EXIT RETENTION)

Design the user journey so visitors feel compelled to explore every floor rather than bouncing:

1. **Fold 1 — 5-Second Clarity & Interactive Buyer Persona Selector (Endowment Effect):**
   - **Top Bar:** Minimalist brand wordmark (`VERIDIAN SQUARE`), subtle live availability indicator (`259 Commercial Units • Narol–Aslali Corridor`), and a single primary CTA button (`Schedule Private Site Visit`).
   - **Hero Overlay (Over 0ms WebP Poster + 3D Canvas):**
     - Eyebrow: `NAROL–ASLALI COMMERCIAL CORRIDOR • AHMEDABAD`
     - `<h1>`: **Built for Businesses That Outgrow Ordinary Street Fronts.**
     - **Interactive ICP Selector Pills (Changes 3D camera highlight, unit specs & CTA dynamically):**
       - `[Retail & Flagship Showrooms]` → Highlights Ground Floor 300–400+ sq.ft. double-height frontage + footfall metrics.
       - `[Corporate & IT Offices]` → Highlights upper quiet-zone floorplates, high-speed elevator core & 1,200+ parking capacity.
       - `[Clinics, Diagnostics & Wellness]` → Highlights dedicated stretcher-friendly lift access & medical-grade zoning.
       - `[Commercial Investors]` → Highlights pre-possession entry pricing, rental yield estimator & Dec 2027 delivery milestones.
2. **Funnel Leakage Prevention (Focused Exploration Mode):**
   - After Fold 2, collapse top navigation clutter into a sleek **Dynamic Sticky Section HUD** that updates contextually as the user scrolls (e.g., *Viewing: Ground Retail 350 Sq.Ft.* + `[Download Floorplan PDF]` + `[Book Site Visit]`).
3. **Interactive Commercial ROI, EMI & Rental Yield Calculator:**
   - A clean, tactile architectural ledger with real-time sliders for **Unit Size (300 to 2,000 sq.ft.)**, **Down Payment %**, and **Expected Monthly Rent/Sq.Ft.**, displaying estimated monthly EMI, projected gross rental yield, and possession-linked payment milestones.
4. **Neighbourhood Time-Travel Connectivity Map (3D/Interactive Spatial Pins):**
   - Instead of a boring static Google Map iframe alone, build an interactive **Spatial Transit & Catchment Diagram** showing real drive times from Veridian Square (Narol–Aslali Road): *Narol Circle (4 Mins)*, *Sardar Patel Ring Road (6 Mins)*, *Vatva GIDC Industrial Hub (10 Mins)*, *Maninagar Railway Station (16 Mins)*, and *SVP International Airport (32 Mins)*, paired with a clean embedded Google Map link.
5. **1-Click "Share Shortlisted Unit" on WhatsApp:**
   - When a user selects a specific floor/unit in the 3D explorer, generate a pre-formatted summary card (Unit Type, Area in Sq.Ft., Floor Level, Estimated Outlay) with a 1-click **"Send Unit Dossier to Partner / Family on WhatsApp"** button.
6. **45% Scroll Human Trust & Transparency Bar (Zero Fake Hype):**
   - Display transparent project governance: *AUDA / GUJRERA Registered Campus*, *1,200+ Planned Parking Bays*, *Direct Developer Desk — Zero Brokerage*, and a real Architectural Advisory Desk contact card with a **2-Hour Callback SLA**.
7. **Unintrusive Scroll-Aware Exit Intent Drawer:**
   - If the visitor moves to exit after exploring units, slide in a subtle bottom-right architectural dossier card (never a full-screen blocking popup): *"Taking a break? Get the complete 259-Unit Floorplate & Payment Schedule PDF on WhatsApp."*

---

## 4. BUILT-IN TECHNICAL SEO, GOOGLE AI OVERVIEWS (AIO) & CRAWLABILITY

Search engines and AI crawlers cannot read inside a `<canvas>`. Enforce strict DOM-first SEO:

1. **Semantic HTML DOM Mirroring:**
   - Every floor specification, unit size (`300 sq.ft.`, `350 sq.ft.`, `400 sq.ft.`), amenity, location landmark, and pricing structure must exist in clean, crawlable HTML (`<section>`, `<article>`, `<table>`, `<dl>`) layered cleanly over or below the 3D viewport—never locked inside JavaScript-only modals.
2. **Answer-First Content Taxonomy (`What → How → When → Which`):**
   - Structure the main editorial sections and the **Commercial Buyer FAQ Accordion** in strict **What → How → When → Which** sequence so Google Search and Google AI Overviews extract direct answers cleanly:
     - *What commercial spaces are available at Veridian Square on Narol–Aslali Road?*
     - *How are parking, fire safety, and customer footfall engineered across the 259 units?*
     - *When is possession scheduled, and how does the construction-linked payment plan work?*
     - *Which unit size (300, 350, or 400+ sq.ft.) fits retail showrooms vs. corporate offices best?*
3. **On-Page Metadata & JSON-LD Structured Data:**
   - Single `<h1>`, logical `<h2>` → `<h3>` hierarchy, unique `<title>` (55–60 chars) and `<meta name="description">` (145–155 chars) targeting *Commercial Shops & Corporate Offices in Narol–Aslali Road, Ahmedabad (2026)*.
   - Include valid `<script type="application/ld+json">` for `RealEstateAgent` / `CommercialRealEstate` (with `geo` coordinates for Narol, Ahmedabad, `areaServed`, `amenityFeature`), `FAQPage`, and `BreadcrumbList`.
   - Include staging `<meta name="robots" content="noindex,nofollow">` with a toggleable comment for live `index,follow`, plus ready-to-deploy `robots.txt` and `sitemap.xml`.

---

## 5. CLIENT-GRADE SECURITY & INDIA DPDP ACT COMPLIANCE

1. **Zero Hardcoded Secrets & Zero `localStorage` Abuse:**
   - Never store lead inquiries or personal data in `localStorage`. Connect the Site Visit & Brochure Download form to a configurable serverless webhook endpoint (`GOOGLE_SHEETS_WEBHOOK_URL` placeholder in a clean config block) with client-side validation, honeypot field (`_gotcha`), and **Cloudflare Turnstile** widget integration ready.
2. **India DPDP Act Compliant Consent Notice:**
   - Directly below every inquiry form, include a clear standalone consent checkbox & notice: *"I consent to Veridian Lifespaces LLP contacting me via Phone/WhatsApp regarding my commercial inquiry at Veridian Square. View Privacy & Data Deletion Policy."*
3. **All Icons via Tabler Icons (`@tabler/icons-webfont`):**
   - Use thin-stroke (`stroke-width: 1.5`) Tabler Icons exclusively (`ti-building-skyscraper`, `ti-sun`, `ti-moon`, `ti-compass`, `ti-car`, `ti-shield-check`, `ti-brand-whatsapp`, `ti-file-download`).

---

## 6. REQUIRED DELIVERABLES IN YOUR OUTPUT

Generate the complete, production-ready codebase organized cleanly into modular files (or a single self-contained previewable `index.html` + modular `css/style.css`, `js/spatial-3d.js`, `js/app.js`, `robots.txt`, and `sitemap.xml`) with:
1. Full working Three.js 3D interactive commercial tower + GSAP ScrollTrigger + Lenis smooth scroll + Day/Night sun-path lighting slider + Interactive Unit/Floor selector + Mobile responsive fallback.
2. Complete Answer-First SEO copy, JSON-LD Schema, interactive ROI/EMI calculator, and DPDP-compliant inquiry flow.
3. A brief 3-line plain-language guide at the end explaining where to swap the `.glb` 3D model path, webhook URL, and WhatsApp number.