(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Scroll reveals (visible by default if scripting fails) */
  const reveals = document.querySelectorAll('[data-reveal]');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* 2. Campaign data & interactive SVG bar chart + layer toggles */
  const CAMPAIGNS = {
    pm: { label: 'Property Management', daily: 41.1, spend90: 2814.38, conv90: 36 },
    maint: { label: 'Per Max Maintenance', daily: 14.67, spend90: 1534.72, conv90: 35 },
    search: { label: 'Home Services Search', daily: 13.67, spend90: 1457.77, conv90: 14 },
    video: { label: 'YouTube Video Views', daily: 6.67, spend90: 723.64, conv90: 0 }
  };

  const METRIC_META = {
    daily: {
      heading: 'Daily budget allocation',
      max: 50,
      midLabel: '$25',
      maxLabel: '$50',
      format: (v) => '$' + v.toFixed(2),
      note: 'Verified consolidated Google Ads daily budgets totaling $76.11/day ($2,315/mo; Rent in Brevard paused Dec 17). Baseline starts at zero.'
    },
    spend90: {
      heading: '90-day campaign spend',
      max: 3000,
      midLabel: '$1,500',
      maxLabel: '$3,000',
      format: (v) => '$' + Math.round(v).toLocaleString('en-US'),
      note: 'Verified 90-day spend (Sep 18 to Dec 16, 2026: $6,530.51 total across all four campaigns).'
    },
    conv90: {
      heading: '90-day tracked leads',
      max: 40,
      midLabel: '20',
      maxLabel: '40',
      format: (v, key) => (key === 'video' ? '17.3k views' : v + ' leads'),
      note: 'Verified 90-day conversions (Sep 18 to Dec 16, 2026: 85 leads across lead campaigns; YouTube tracks 17,312 views).'
    }
  };

  let currentMetric = 'daily';
  const activeLayers = { pm: true, maint: true, search: true, video: true };

  function updateBudgetChart() {
    const meta = METRIC_META[currentMetric];
    const heading = document.getElementById('budgetChartHeading');
    const note = document.getElementById('budgetChartNote');
    const midAxis = document.querySelector('[data-axis="mid"]');
    const maxAxis = document.querySelector('[data-axis="max"]');

    if (heading) heading.textContent = meta.heading;
    if (note) note.textContent = meta.note;
    if (midAxis) midAxis.textContent = meta.midLabel;
    if (maxAxis) maxAxis.textContent = meta.maxLabel;

    Object.keys(CAMPAIGNS).forEach((key) => {
      const value = CAMPAIGNS[key][currentMetric];
      const ratio = Math.max(0.015, Math.min(1, value / meta.max));
      const bar = document.querySelector(`[data-bar="${key}"]`);
      const valEl = document.querySelector(`[data-val="${key}"]`);
      const row = document.querySelector(`[data-bar-row="${key}"]`);
      const enabled = activeLayers[key];

      if (bar) {
        bar.style.transform = `scaleX(${enabled ? ratio : 0.02})`;
        bar.style.opacity = enabled ? '1' : '0.25';
      }
      if (valEl) {
        valEl.textContent = meta.format(value, key);
        valEl.style.opacity = enabled ? '1' : '0.35';
      }
      if (row) {
        row.style.opacity = enabled ? '1' : '0.45';
      }
    });
  }

  document.querySelectorAll('.seg [data-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg [data-metric]').forEach((b) => b.setAttribute('aria-selected', 'false'));
      btn.setAttribute('aria-selected', 'true');
      currentMetric = btn.dataset.metric;
      updateBudgetChart();
    });
  });

  document.querySelectorAll('.switch[data-layer]').forEach((sw) => {
    sw.addEventListener('click', () => {
      const key = sw.dataset.layer;
      const next = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(next));
      activeLayers[key] = next;
      updateBudgetChart();
    });
  });

  updateBudgetChart();

  /* 3. Interactive Campaign Benefits Switcher (with keyboard arrow support) */
  const tablist = document.querySelector('[data-switcher]');
  if (tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const activateTab = (tab, moveFocus) => {
      tabs.forEach((t) => {
        const isCurrent = t === tab;
        t.setAttribute('aria-selected', String(isCurrent));
        t.tabIndex = isCurrent ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !isCurrent;
      });
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activateTab(tab, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          activateTab(tabs[(idx + 1) % tabs.length], true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          activateTab(tabs[(idx - 1 + tabs.length) % tabs.length], true);
        }
      });
    });
  }

  /* 4. Vantage Point-Cloud Canvas (Hero Signature) */
  const stage = document.querySelector('[data-loop]');
  const canvas = document.getElementById('heroCloud');
  const toggleBtn = stage ? stage.querySelector('[data-loop-toggle]') : null;
  const statusEl = document.getElementById('cloudStatus');

  if (stage && canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const points = [];
    const rng = (() => {
      let s = 441568;
      return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
    })();

    // Generate Brevard coastal terrain + 4 elevated campaign clusters
    const clusters = [
      { key: 'pm', cx: -0.95, cz: -0.55, r: 0.55, h: 0.72, n: 650 },
      { key: 'maint', cx: 0.75, cz: -0.35, r: 0.48, h: 0.56, n: 550 },
      { key: 'search', cx: -0.15, cz: 0.65, r: 0.46, h: 0.52, n: 520 },
      { key: 'video', cx: 1.05, cz: 0.65, r: 0.36, h: 0.34, n: 340 }
    ];

    // Base terrain grid of points
    for (let i = 0; i < 2200; i++) {
      const x = (rng() - 0.5) * 4.2;
      const z = (rng() - 0.5) * 3.0;
      const ridge = Math.sin(x * 1.4) * Math.cos(z * 1.2) * 0.12 + (rng() - 0.5) * 0.04;
      points.push({ x, y: ridge - 0.35, z, layer: 'base', found: false });
    }

    // Campaign signal clusters
    clusters.forEach((c) => {
      for (let i = 0; i < c.n; i++) {
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * c.r;
        const x = c.cx + Math.cos(a) * rad;
        const z = c.cz + Math.sin(a) * rad;
        const dome = Math.cos((rad / c.r) * (Math.PI / 2)) * c.h;
        const y = dome - 0.35 + (rng() - 0.5) * 0.05;
        points.push({ x, y, z, layer: c.key, found: rad < c.r * 0.55 });
      }
    });

    const state = {
      seen: true,
      hover: false,
      focus: false,
      held: reducedMotion,
      angle: 0.42,
      sweep: 0.35,
      tiltX: 0,
      tiltY: 0
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = stage.getBoundingClientRect();
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const draw = () => {
      const rect = stage.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const cosY = Math.cos(state.angle + state.tiltX * 0.08);
      const sinY = Math.sin(state.angle + state.tiltX * 0.08);
      const pitch = 0.58 + state.tiltY * 0.05;
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const scale = Math.min(w, h) * 0.42;
      const sweepX = (state.sweep * 2 - 1) * 2.2;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.layer !== 'base' && !activeLayers[p.layer]) continue;

        const rx = p.x * cosY - p.z * sinY;
        const rz = p.x * sinY + p.z * cosY;
        const ry = p.y * cosP - rz * sinP;
        const dz = p.y * sinP + rz * cosP + 4.4;
        if (dz <= 0.6) continue;

        const sx = w * 0.5 + (rx / dz) * scale * 2.4;
        const sy = h * 0.52 - (ry / dz) * scale * 2.4;
        if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;

        const edgeFade = Math.max(0, 1 - Math.hypot((sx - w * 0.5) / (w * 0.52), (sy - h * 0.5) / (h * 0.52)) * 0.85);
        const depthAlpha = Math.max(0.12, Math.min(1, (5.6 - dz) / 3.4)) * edgeFade;
        const distToSweep = Math.abs(p.x - sweepX);
        const inSweep = distToSweep < 0.24 ? 1 - distToSweep / 0.24 : 0;

        if (p.found && p.layer !== 'base') {
          const alpha = Math.min(0.95, depthAlpha * (0.65 + inSweep * 0.35));
          ctx.fillStyle = `rgba(182, 245, 76, ${alpha.toFixed(3)})`;
        } else if (inSweep > 0.15) {
          const alpha = Math.min(0.92, depthAlpha * (0.55 + inSweep * 0.45));
          ctx.fillStyle = `rgba(232, 242, 248, ${alpha.toFixed(3)})`;
        } else {
          const heightTone = Math.max(0, Math.min(1, (p.y + 0.45) * 1.1));
          const r = Math.round(112 + heightTone * 115);
          const g = Math.round(138 + heightTone * 105);
          const b = Math.round(166 + heightTone * 85);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(depthAlpha * 0.85).toFixed(3)})`;
        }

        const size = Math.max(1.1, (4.8 / dz) * (p.found ? 1.55 : 1.15));
        ctx.fillRect(sx, sy, size, size);
      }
    };

    let rafId = 0;
    let lastTs = 0;

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const running = state.seen && !state.hover && !state.focus && !state.held;
      if (running) {
        state.angle += dt * ((Math.PI * 2) / 120);
        state.sweep = (state.sweep + dt / 7) % 1;
        draw();
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const syncLoop = () => {
      const running = state.seen && !state.hover && !state.focus && !state.held;
      stage.classList.toggle('is-running', running);
      if (toggleBtn) toggleBtn.textContent = state.held ? 'Play' : 'Pause';
      if (statusEl) {
        statusEl.textContent = state.held
          ? 'Brevard County signal map, paused'
          : 'Brevard County signal map, turning slowly';
      }
      draw();
      if (running && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        state.held = !state.held;
        syncLoop();
      });
    }

    stage.addEventListener('pointerenter', () => { state.hover = true; syncLoop(); });
    stage.addEventListener('pointerleave', () => { state.hover = false; state.tiltX = 0; state.tiltY = 0; syncLoop(); });
    stage.addEventListener('pointermove', (e) => {
      if (reducedMotion) return;
      const rect = stage.getBoundingClientRect();
      state.tiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      state.tiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) draw();
    });
    stage.addEventListener('focusin', () => { state.focus = true; syncLoop(); });
    stage.addEventListener('focusout', () => { state.focus = false; syncLoop(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        state.seen = entry.isIntersecting;
        syncLoop();
      }).observe(stage);
    }

    // Re-render cloud immediately when layer toggles change
    document.querySelectorAll('.switch[data-layer]').forEach((sw) => {
      sw.addEventListener('click', () => draw());
    });

    syncLoop();
  }

  /* 5. Negative Keywords Modal Dialog */
  const OUT_OF_AREA_CITIES = [
    '"gainesville"', '"vero beach"', '"orlando"', '"kissimmee"', '"daytona"',
    '"daytona beach"', '"new smyrna"', '"jacksonville"', '"tampa"', '"st petersburg"',
    '"clearwater"', '"miami"', '"fort lauderdale"', '"west palm beach"', '"boca raton"',
    '"fort pierce"', '"port st lucie"', '"stuart"', '"ocala"', '"sarasota"',
    '"naples"', '"fort myers"', '"tallahassee"', '"pensacola"', '"san antonio"'
  ];

  const NEGATIVE_GROUPS = {
    maint: [
      {
        title: 'Per Max Maintenance: Property management, HOA, grants, and DIY',
        terms: [
          '"property management"', '"property manager"', '"property managers"', '"hoa"',
          '"rental"', '"tenant"', '"free"', '"grants"', '"grant"', '"rebuild florida"',
          '"lowes"', '"lowe\'s"', '"home depot"', '"cheap"', '"diy"', '"statute"'
        ]
      },
      {
        title: 'Per Max Maintenance: Out-of-area cities',
        terms: OUT_OF_AREA_CITIES
      },
      {
        title: 'Home Services Search: Off-topic, utility, grants, and DIY',
        terms: [
          '"property management"', '"property manager"', '"property managers"', '"hoa"',
          '"rental"', '"tenant"', '"free"', '"can\'t afford"', '"cant afford"', '"grant"',
          '"grants"', '"rebuild florida"', '"seniors"', '"electric company"', '"power company"',
          '"fpl"', '"supply"', '"parts"', '"diy"', '"how to"', '"things that"',
          '"recommendations"', '"mobile home"', '"solar"', '"rv"', '"jobs"', '"careers"',
          '"salary"', '"lowes"', '"home depot"', '"cheap"'
        ]
      },
      {
        title: 'Home Services Search: Out-of-area cities',
        terms: OUT_OF_AREA_CITIES
      }
    ],
    pm: [
      {
        title: 'Property Management: Tenant and renter searches',
        terms: [
          '"rent from owner"', '"tenant"', '"tenants"', '"find a property"', '"3 bedroom"',
          '"4 bedroom"', '"apartment"', '"condo for rent"', '"home for rent"', '"renting"',
          '"application"', '"apartments.com"', '"trulia"', '"realtor"', '"hotpads"', '"craigslist"'
        ]
      },
      {
        title: 'Property Management: Home maintenance and repair queries',
        terms: [
          '"plumbing"', '"electrician"', '"electrical"', '"ac repair"', '"hvac"',
          '"air conditioning"', '"handyman"', '"roof repair"', '"roofing"', '"home services"',
          '"gfci"', '"how to"', '"diy"', '"cabinet"'
        ]
      },
      {
        title: 'Property Management: Jobs and government lookups',
        terms: ['"property appraiser"', '"jobs"', '"careers"', '"salary"', '"how to become"']
      },
      {
        title: 'Property Management: Out-of-area cities',
        terms: OUT_OF_AREA_CITIES
      }
    ]
  };

  const negDialog = document.getElementById('negativesDialog');
  const negBody = document.getElementById('negDialogBody');
  const negSub = document.getElementById('negDialogSub');

  if (negDialog && negBody) {
    const negTabs = Array.from(negDialog.querySelectorAll('[data-neg-tab]'));

    const renderNegatives = (filter) => {
      negTabs.forEach((t) => {
        const active = t.dataset.negTab === filter;
        t.setAttribute('aria-selected', String(active));
      });

      const groups =
        filter === 'all'
          ? [...NEGATIVE_GROUPS.maint, ...NEGATIVE_GROUPS.pm]
          : NEGATIVE_GROUPS[filter] || [];

      const total = groups.reduce((sum, g) => sum + g.terms.length, 0);
      if (negSub) {
        const label =
          filter === 'maint'
            ? 'Home Maintenance campaigns (41 on Per Max Maintenance, 56 on Search).'
            : filter === 'pm'
              ? 'PerMax Property Management campaign (60 phrase-match exclusions).'
              : 'All 157 phrase-match exclusions added across One Call campaigns on December 16, 2026.';
        negSub.textContent = `${label} (${total} terms shown)`;
      }

      negBody.innerHTML = '';
      groups.forEach((group) => {
        const section = document.createElement('section');
        section.className = 'neg-group';

        const head = document.createElement('div');
        head.className = 'neg-group__head';

        const h3 = document.createElement('h3');
        h3.textContent = group.title;

        const count = document.createElement('span');
        count.className = 'neg-group__count num';
        count.textContent = `${group.terms.length} terms`;

        head.append(h3, count);

        const ul = document.createElement('ul');
        ul.className = 'neg-tags';
        group.terms.forEach((term) => {
          const li = document.createElement('li');
          li.textContent = term;
          ul.appendChild(li);
        });

        section.append(head, ul);
        negBody.appendChild(section);
      });
    };

    document.querySelectorAll('[data-neg-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scope = btn.dataset.negOpen || 'all';
        renderNegatives(scope);
        if (typeof negDialog.showModal === 'function') {
          negDialog.showModal();
        } else {
          negDialog.setAttribute('open', '');
        }
      });
    });

    negTabs.forEach((tab) => {
      tab.addEventListener('click', () => renderNegatives(tab.dataset.negTab));
    });

    const closeBtn = negDialog.querySelector('[data-neg-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => negDialog.close());
    }

    negDialog.addEventListener('click', (e) => {
      if (e.target === negDialog) negDialog.close();
    });
  }

  /* 6. Rich Hover / Focus / Tap Explainer Popover with Examples */
  const TIPS = {
    'hero-budget': {
      title: 'Unified monthly budget ($2,315/mo)',
      body: 'Combines One Call’s $61.01/day with $15.10/day moved from paused Rent in Brevard campaigns ($0 added combined spend).',
      example: 'Breakdown: Property Management $41.10/day, Per Max Maintenance $14.67/day, Home Services Search $13.67/day, YouTube Video $6.67/day.'
    },
    'hero-campaigns': {
      title: 'All 4 active campaigns tuned',
      body: 'Each campaign in ONE CALL MGMT, LLC was audited individually so maintenance, property management, and awareness stop overlapping.',
      example: 'Includes Per Max Maintenance, PerMax Property Management, Leads-Search-Home-Services, and Video views.'
    },
    'hero-negatives': {
      title: '157 negative keywords added',
      body: 'Click this figure to inspect the full list of phrase-match exclusions added on December 16, 2026.',
      example: 'Stops wasted clicks on queries like "get a new roof for free", "electric company melbourne fl", "rent from owner", and non-Brevard cities.'
    },
    'hero-leads': {
      title: '85 tracked leads (90-day baseline)',
      body: 'Verified conversions across your three lead campaigns over the past 90 days (Sep 18 to Dec 16, 2026).',
      example: '35 leads on Per Max Maintenance, 36 on PerMax Property Management, and 14 on Home Services Search (plus 17,312 views on YouTube).'
    },
    'callout-spend': {
      title: 'Daily spend rate ($76.11/day)',
      body: 'Unified daily budget across all four One Call campaigns in Brevard County after pausing Rent in Brevard on Dec 17.',
      example: 'Moving $15.10/day from Rent in Brevard into Property Management puts the exact same combined spend behind One Call’s 2.3x lower CPA engine.'
    },
    'callout-ecl': {
      title: 'Call Tracking System Enhanced Conversions',
      body: 'Newly activated between the call tracking system and Google Ads so leads are matched securely using hashed phone numbers and emails.',
      example: 'Example: When an iPhone/Safari visitor submits a quote form and cookies are blocked, Google Ads still credits the exact ad click.'
    },
    'layer-pm': {
      title: 'PerMax Property Management ($41.10/day)',
      body: 'Your largest campaign, upgraded on Dec 17 with Rent in Brevard’s $15.10/day budget and routed strictly to landlord pages.',
      example: 'Example: Replaced renter and home-repair sitelinks with Get Started, Owner Resources, Contact Us, and About One Call.'
    },
    'layer-maint': {
      title: 'Per Max Maintenance ($14.67/day)',
      body: 'Refreshed ad copy, videos, and display paths to resolve policy restrictions and lift delivery across Brevard County.',
      example: 'Example: Linked (321) 329-0878 as a direct call extension and added 41 negatives blocking Property Management and out-of-area cities.'
    },
    'layer-search': {
      title: 'Home Services Search ($13.67/day)',
      body: 'Rebuilt as a pure Google Search campaign with all five Responsive Search Ads matched to their exact service pages.',
      example: 'Example: Removed Display Network & Search Partners so clicks only come from active searches like "Brevard electrician" or "AC repair near me".'
    },
    'layer-video': {
      title: 'YouTube Video Views ($6.67/day)',
      body: 'Switched from broad display/TV delivery to targeted Brevard Homeowners on YouTube mobile and desktop.',
      example: 'Example: Lowered max CPV from $0.25 to $0.07, capped frequency at 3 impressions/week, and loaded 4 on-brand Home Maintenance videos.'
    },
    'shift-search': {
      title: '100% Google Search focus',
      body: 'In the prior 30 days, only 16.7% of Search campaign spend actually went to Google Search while 83.3% went to partner sites and display banners.',
      example: 'Example: Unchecking Search Partners and Display Network puts every Search dollar behind homeowners actively searching for plumbing, electrical, HVAC, or repairs.'
    },
    'shift-pm': {
      title: '4 of 4 landlord-focused sitelinks',
      body: 'Six of seven previous sitelinks sent Property Management clicks to Home Services pages or the renter-facing Find A Property page.',
      example: 'Example: A landlord searching for management now sees Get Started, Owner Resources, Contact Us, and About One Call instead of Plumbing or Find A Property.'
    },
    'shift-video': {
      title: '100% YouTube homeowner delivery',
      body: 'Previously 34.2% of Video spend ran on non-YouTube Display Video Partners (such as mobile puzzle games) and 48.8% played on living-room TVs.',
      example: 'Example: Restricting to YouTube mobile and computers with Homeowner audiences ensures Brevard residents can watch and tap straight to /home-services/.'
    },
    'shift-bidding': {
      title: 'Bidding focused strictly on new leads',
      body: 'Streamlined primary bidding goals to Form Capture, First Time Phone Call, and Calls from ads while keeping repeat calls tracked as observe-only.',
      example: 'Example: Google’s Smart Bidding now hunts for brand-new homeowners and landlords instead of spending budget on existing clients calling back.'
    },
    'ben-maint-1': {
      title: 'Broader ad eligibility on Per Max Maintenance',
      body: 'Google had limited delivery due to generic ad copy and off-topic videos; we refreshed headlines, descriptions, paths, and videos with clear One Call branding.',
      example: 'Example: Replaced "Property Management Services" and "Your Home’s Maintenance Angel" with "One Call Home Maintenance" and "One Call MGMT Home Repair".'
    },
    'ben-maint-2': {
      title: 'Pure Google Search intent',
      body: 'Turned off Display Network, Search Partners, and automated AI ad-link expansion on Home Services Search.',
      example: 'Example: Stopped showing automated links like "Business Opportunity" and "Tenant Handbook" beneath electrical and plumbing ads.'
    },
    'ben-maint-3': {
      title: 'Direct mobile calls counted in bidding',
      body: 'Over 85% of Home Services Search traffic is on mobile phones; direct ad calls are now included in Search bidding and linked on Per Max Maintenance.',
      example: 'Example: When a homeowner taps (321) 329-0878 directly on the search result, Google records the call conversion and bids smarter for similar callers.'
    },
    'ben-maint-4': {
      title: 'Local and out-of-state Brevard owner reach',
      body: 'Kept "Presence or interest" targeting active on both campaigns while blocking 25 non-Brevard cities and non-buyer searches.',
      example: 'Example: A seasonal owner in New York searching "home maintenance Melbourne FL" still sees One Call, while "handyman Gainesville" or "free roof" are blocked.'
    },
    'ben-pm-1': {
      title: 'Owner-only landing destinations',
      body: 'Updated sitelinks and added 7 Final URL exclusions (/home-services, /find-a-property, /tenant-resources, /blog, /videos, /business-opportunity, /about-us).',
      example: 'Example: Prevents Google from automatically sending landlord clicks to /find-a-property/ (renters) or /home-services/ (repairs).'
    },
    'ben-pm-2': {
      title: 'Cohesive landlord brand creative',
      body: 'Removed a misspelled ad graphic, polished descriptions for Brevard property owners, and replaced 3 off-topic videos with landlord content.',
      example: 'Example: Added One Call’s "How Does Professional Rent Collection Work? Why Landlords Need Property Management" video to Asset Group 1.'
    },
    'ben-pm-3': {
      title: 'All requested property lines kept active',
      body: 'Retained all 34 search themes covering residential, short-term/Airbnb/VRBO, HOA, and commercial management while adding 60 exclusions.',
      example: 'Example: Blocks renter queries like "rent from owner", "3 bedroom", and "apartments.com" without turning off Airbnb, HOA, or commercial owner leads.'
    },
    'ben-pm-4': {
      title: 'Stronger landlord ad extensions',
      body: 'Added campaign-level callouts and a five-service structured snippet alongside your active (321) 329-0878 call button.',
      example: 'Example: Displays "Free Rental Analysis", "Vetted Tenants", "Serving Brevard County", and "Full-Service Management" right in the search result.'
    },
    'ben-vid-1': {
      title: 'Dedicated Brevard homeowner audiences',
      body: 'Replaced wide-open delivery with a targeted audience combining Homeowners and active home-services shoppers.',
      example: 'Example: Targets Brevard residents actively researching Home Improvement, Plumbing Services, Electrician Services, and Property Maintenance.'
    },
    'ben-vid-2': {
      title: 'More unique households per dollar',
      body: 'Added weekly frequency caps (3 impressions and 1 view per person per week) and lowered the max CPV bid from $0.25 to $0.07.',
      example: 'Example: Prevents showing the same video repeatedly to one household, introducing One Call to far more Brevard homeowners on $6.67/day.'
    },
    'ben-vid-3': {
      title: 'YouTube mobile and desktop delivery',
      body: 'Unchecked Google Video Partners, TV screens, and tablets, and set language to English.',
      example: 'Example: Reaches homeowners on phones and computers where they can tap "Contact Us" straight to onecallmgmt.com/home-services/.'
    },
    'ben-vid-4': {
      title: 'Vertical and horizontal video mix',
      body: 'Removed 3 off-topic videos and paired 2 vertical videos with 2 horizontal Home Maintenance videos plus a clear headline.',
      example: 'Example: Covers both YouTube Shorts/in-feed (vertical) and standard in-stream YouTube ads (horizontal) under "One Call Home Maintenance".'
    },
    'ben-trk-1': {
      title: 'iPhone and cross-device lead recovery',
      body: 'Turned on Enhanced Conversions for Leads in the call tracking system so hashed phone and email data supplements browser cookies.',
      example: 'Example: Recovers attribution on iOS/Safari form leads (like recent gbraid-only submissions) that standard cookie tracking misses.'
    },
    'ben-trk-2': {
      title: '30-second minimum call threshold',
      body: 'Added a Google Ads Call Integration Filter in the call tracking system so only calls lasting over 30 seconds are sent as conversions.',
      example: 'Example: Accidental dials and quick hangups stop teaching Google’s algorithm to chase low-intent callers.'
    },
    'ben-trk-3': {
      title: 'Automated bidding tuned to new leads',
      body: 'Moved Repeat Phone Call and the inactive website call tag to Secondary while keeping Form Capture, First Time Phone Call, and Calls from ads Primary.',
      example: 'Example: Existing customers calling back still appear in reports, while Google Ads focuses spend on winning brand-new One Call clients.'
    },
    'ben-trk-4': {
      title: 'Zero added monthly tool cost',
      body: 'Every Google Ads and call tracking system upgrade used features included in your existing accounts.',
      example: 'Example: Your existing 4-number call tracking pool stays unchanged with $0 in added monthly subscription or tracking-number charges.'
    },
    'next-1': {
      title: '24 to 48 hour review window',
      body: 'Google automatically reviews edited ads and asset groups within one business day.',
      example: 'Example: Per Max Maintenance moves from "Pending" back to "Eligible", and Enhanced Conversions data from the call tracking system appears as new leads arrive.'
    },
    'next-2': {
      title: '2 to 4 week learning & lift',
      body: 'Automated bidding adapts over the next few weeks to cleaner traffic, 157 new negative keywords, and >30-second call signals.',
      example: 'Example: Expect fewer irrelevant inquiries, stronger mobile attribution, and steadier cost per qualified lead across both service lines.'
    },
    'next-3': {
      title: 'Optional landing page review polish',
      body: 'The embedded Google Reviews widget on /home-services/ currently shows a few older reviews referencing legacy company names.',
      example: 'Example: Filtering that widget to reviews mentioning One Call builds immediate brand confidence for homeowners and Google reviewers alike.'
    },
    'next-sms': {
      title: 'How Click-to-SMS ads work for One Call',
      body: 'Adds a tap-to-text button directly under your mobile ads, scheduled strictly during hours your team replies to texts.',
      example: 'Example: A homeowner taps "Message" and their SMS app opens pre-filled with "Hi One Call, I’d like a quote for home maintenance in Brevard County."'
    },
    'next-rib': {
      title: 'Completed Dec 17: Rent in Brevard (556-862-7433) merged into One Call',
      body: 'All 5 legacy Rent in Brevard campaigns ($1,637.61 90d spend / 9 leads = $181.96 CPA) were paused on Dec 17 and their $15.10/day moved to One Call Property Management ($78.18 CPA).',
      example: 'Result: One Call now runs at $76.11/day ($2,315/mo) with $0 extra combined spend, zero two-brand auction overlap, and ~+12 benchmark leads/quarter.'
    }
  };

  const popover = document.getElementById('infoPopover');
  const popTitle = document.getElementById('infoPopoverTitle');
  const popBody = document.getElementById('infoPopoverBody');
  const popEx = document.getElementById('infoPopoverExample');

  if (popover && popTitle && popBody && popEx) {
    let activeTrigger = null;
    let showTimer = 0;
    let hideTimer = 0;

    const positionPopover = (trigger) => {
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 16;
      const popRect = popover.getBoundingClientRect();

      let left = rect.left + rect.width / 2 - popRect.width / 2;
      left = Math.max(pad, Math.min(vw - popRect.width - pad, left));

      let top = rect.top - popRect.height - 10;
      if (top < pad) {
        top = rect.bottom + 10;
      }
      if (top + popRect.height > vh - pad) {
        top = Math.max(pad, vh - popRect.height - pad);
      }

      popover.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    };

    const showPopover = (trigger) => {
      const data = TIPS[trigger.dataset.tip];
      if (!data) return;
      clearTimeout(hideTimer);
      activeTrigger = trigger;
      popTitle.textContent = data.title;
      popBody.textContent = data.body;
      if (data.example) {
        popEx.textContent = data.example;
        popEx.hidden = false;
      } else {
        popEx.hidden = true;
      }
      popover.hidden = false;
      positionPopover(trigger);
      requestAnimationFrame(() => popover.classList.add('is-open'));
    };

    const hidePopover = () => {
      clearTimeout(showTimer);
      popover.classList.remove('is-open');
      hideTimer = setTimeout(() => {
        if (!popover.classList.contains('is-open')) {
          popover.hidden = true;
          activeTrigger = null;
        }
      }, 140);
    };

    document.querySelectorAll('[data-tip]').forEach((el) => {
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        clearTimeout(hideTimer);
        clearTimeout(showTimer);
        showTimer = setTimeout(() => showPopover(el), 180);
      });
      el.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        clearTimeout(showTimer);
        hideTimer = setTimeout(() => hidePopover(), 140);
      });
      el.addEventListener('focus', () => {
        clearTimeout(showTimer);
        showPopover(el);
      });
      el.addEventListener('blur', () => {
        hideTimer = setTimeout(() => hidePopover(), 100);
      });
      el.addEventListener('click', (e) => {
        if (el.matches('button[data-neg-open]')) {
          hidePopover();
          return;
        }
        if (activeTrigger === el && !popover.hidden) {
          hidePopover();
        } else {
          showPopover(el);
        }
      });
    });

    popover.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    popover.addEventListener('pointerleave', () => {
      hideTimer = setTimeout(() => hidePopover(), 120);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !popover.hidden) hidePopover();
    });

    window.addEventListener('scroll', () => {
      if (activeTrigger && !popover.hidden) positionPopover(activeTrigger);
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (activeTrigger && !popover.hidden) positionPopover(activeTrigger);
    }, { passive: true });
  }
})();
