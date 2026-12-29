(() => {
  'use strict';

  const find = (selector, root = document) => root.querySelector(selector);
  const findAll = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = Boolean(window.gsap && window.ScrollTrigger) && !calm;
  const phoneLayout = matchMedia('(max-width: 1023px) and (orientation: portrait), (max-width: 699px)');
  const hasMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canAnimate) document.documentElement.classList.add('hasMotion');

  const drawSvg = (name, attrs, parent) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    parent.append(node);
    return node;
  };
  const setCurrent = (items, index) => items.forEach((item, i) => item.classList.toggle('isCurrent', i === index));

  /* Smooth scrolling */
  let lenis = null;
  if (canAnimate) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const goTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else if (typeof target === 'number') scrollTo({ top: target });
    else target.scrollIntoView();
  };
  const menuDrawer = find('#menuDrawer');
  // A pinned section sits inside a spacer; scroll to the spacer so links land at its start
  const anchorOf = (section) => (section.parentElement.classList.contains('pin-spacer') ? section.parentElement : section);
  findAll('a[href^="#"]').forEach((link) => link.addEventListener('click', (event) => {
    const section = find(link.hash);
    if (!section) return;
    event.preventDefault();
    if (menuDrawer.contains(link)) {
      menuDrawer.addEventListener('hidden.bs.drawer', () => goTo(anchorOf(section)), { once: true });
      window.bootstrap.Drawer.getOrCreateInstance(menuDrawer).hide();
    } else goTo(anchorOf(section));
  }));

  /* Header and mobile bar */
  const siteHeader = find('#siteHeader');
  const mobileBar = find('.mobileBar');
  let lastScroll = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastScroll) > 6) {
      siteHeader.classList.toggle('isHidden', y > lastScroll && y > innerHeight * 0.4);
      lastScroll = y;
    }
    mobileBar.classList.toggle('isShown', y > innerHeight * 0.6);
  }, { passive: true });

  /* 3D model and its figures */
  const tower = window.createTowerModel ? window.createTowerModel(find('#modelCanvas'), { calm }) : null;
  const factSteps = findAll('.factStep');
  const factButtons = findAll('#factNav button');
  let factTrigger = null;
  const showFact = (index) => {
    setCurrent(factSteps, index);
    factButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    if (tower) tower.setStep(index);
  };
  factButtons.forEach((button, i) => button.addEventListener('click', () => {
    if (factTrigger) goTo(factTrigger.start + (factTrigger.end - factTrigger.start) * ((i + 0.6) / factSteps.length));
    else showFact(i);
  }));

  /* Drive-time orbit: rings lie on a tilted plane, places travel along them */
  const orbitStage = find('#orbitStage');
  const orbitSvg = find('svg', orbitStage);
  const rings = [
    { id: 'ring15', size: 0.47, offset: 0.3 },
    { id: 'ring30', size: 0.76, offset: 1.0 },
    { id: 'ring40', size: 1, offset: 0.1 },
  ].map((ring) => {
    const line = drawSvg('ellipse', { class: 'orbitLine' }, orbitSvg);
    const places = findAll(`#${ring.id}Pane li`).map((item) => {
      const label = document.createElement('span');
      label.className = 'orbitPlace';
      label.textContent = item.textContent;
      orbitStage.append(label);
      return label;
    });
    return { ...ring, line, places };
  });
  const orbit = { turn: 0, open: canAnimate ? 0 : 1, tilt: 0.56 };
  const drawOrbit = () => {
    const w = orbitStage.clientWidth; const h = orbitStage.clientHeight;
    const middle = w > 700 ? w * 0.53 : w / 2;
    find('.orbitCore').style.left = `${middle}px`;
    const phone = phoneLayout.matches;
    const compact = phone || innerWidth < 1200;
    const reach = phone ? w * 0.4 : Math.min(w * 0.38, h * 0.8);
    rings.forEach((ring, r) => {
      const rx = reach * (compact ? 0.72 + ring.size * 0.28 : ring.size) * clamp(orbit.open * 1.5 - r * 0.25); const ry = rx * (phone ? 0.8 : orbit.tilt);
      Object.entries({ cx: middle, cy: h / 2, rx, ry }).forEach(([key, value]) => ring.line.setAttribute(key, value));
      ring.places.forEach((label, i) => {
        const angle = ring.offset + (i / ring.places.length) * Math.PI * 2 + orbit.turn * (1.25 - ring.size * 0.5) * (r % 2 ? -1 : 1);
        const near = (Math.sin(angle) + 1) / 2;
        const half = label.offsetWidth / 2 + 6;
        const x = clamp(middle + Math.cos(angle) * rx, Math.min(half, w / 2), Math.max(w - half, w / 2));
        label.style.transform = `translate(${x}px, ${h / 2 + Math.sin(angle) * ry}px) translate(-50%, -50%) scale(${0.78 + near * 0.3})`;
        label.style.zIndex = Math.round(near * 20);
      });
    });
  };
  const showRing = (id) => rings.forEach((ring) => {
    const isActive = ring.id === id;
    ring.line.classList.toggle('isActive', isActive);
    ring.places.forEach((label) => label.classList.toggle('isActive', isActive));
  });
  showRing('ring15');
  drawOrbit();
  addEventListener('resize', drawOrbit);
  findAll('.driveTabs [data-ring]').forEach((tab) => tab.addEventListener('shown.bs.tab', () => showRing(tab.dataset.ring)));

  /* Portfolio rail: filter, arrows, drag, depth inside every card */
  const rail = find('#projectRail');
  const cards = findAll('.projectCard');
  const cardParts = cards.map((card) => ({ card, photo: find('.projectPhoto', card), pop: find('.projectPop', card) }));
  const filterButtons = findAll('.filterButton');
  const previous = find('#projectPrev');
  const next = find('#projectNext');
  const updateRail = () => {
    previous.disabled = rail.scrollLeft < 4;
    next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4;
    if (!canAnimate) return;
    cardParts.forEach(({ card, photo, pop }) => {
      if (card.hidden) return;
      const box = card.getBoundingClientRect();
      if (box.right < -80 || box.left > innerWidth + 80) return;
      const side = clamp(((box.left + box.width / 2) / innerWidth - 0.5) * 2, -1.2, 1.2);
      photo.style.transform = `translateX(${side * -5}%) scale(1.14)`;
      if (pop) pop.style.transform = `translateX(${side * -5}%) scale(1.14)`;
    });
  };
  const showGroup = (group) => {
    cards.forEach((card) => { card.hidden = group !== 'all' && card.dataset.group !== group; });
    rail.scrollLeft = 0;
    updateRail();
    if (canAnimate) gsap.fromTo(cards.filter((card) => !card.hidden).slice(0, 6), { y: 120, rotateY: -35, opacity: 0 }, { y: 0, rotateY: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out', overwrite: true });
  };
  filterButtons.forEach((button) => button.addEventListener('click', () => {
    filterButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    showGroup(button.dataset.filter);
  }));
  const slide = (direction) => rail.scrollBy({ left: direction * rail.clientWidth * 0.6, behavior: calm ? 'auto' : 'smooth' });
  previous.addEventListener('click', () => slide(-1));
  next.addEventListener('click', () => slide(1));
  rail.addEventListener('scroll', updateRail, { passive: true });
  addEventListener('resize', updateRail);
  let drag = null;
  rail.addEventListener('pointerdown', (event) => { if (event.pointerType === 'mouse' && event.button === 0) drag = { x: event.clientX, left: rail.scrollLeft }; });
  addEventListener('pointermove', (event) => {
    if (!drag) return;
    rail.classList.add('isDragging');
    rail.scrollLeft = drag.left - (event.clientX - drag.x) * 1.2;
  });
  ['pointerup', 'pointercancel'].forEach((type) => addEventListener(type, () => { drag = null; rail.classList.remove('isDragging'); }));
  findAll('img', rail).forEach((image) => { image.draggable = false; });
  updateRail();

  /* Early advantage: a sun that turns one ray per advantage */
  const sunDial = find('#sunDial');
  const dialTurn = drawSvg('g', {}, sunDial);
  const point = (radius, degrees) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return `${(radius * Math.cos(a)).toFixed(1)} ${(radius * Math.sin(a)).toFixed(1)}`;
  };
  const dialRays = Array.from({ length: 15 }, (_, i) => {
    const ray = drawSvg('path', { class: 'dialRay', d: `M${point(240, i * 24 - 8)}L${point(470, i * 24 - 9.6)}A470 470 0 0 1 ${point(470, i * 24 + 9.6)}L${point(240, i * 24 + 8)}A240 240 0 0 0 ${point(240, i * 24 - 8)}Z` }, dialTurn);
    return ray;
  });
  drawSvg('circle', { class: 'dialCore', r: 205 }, sunDial);
  const earlySteps = findAll('.earlyStep');
  const showEarly = (index) => {
    setCurrent(earlySteps, index);
    dialRays.forEach((ray, i) => ray.classList.toggle('isActive', i === index));
  };
  showEarly(0);

  /* Enquiry form: static site, so it hands the details to WhatsApp */
  const salesNumber = '919071204343';
  const mobileDigits = (value) => value.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  const enquiryRules = {
    name: (value) => value.trim().length > 1,
    phone: (value) => /^[6-9]\d{9}$/.test(mobileDigits(value)),
  };
  let hasEnquired = false;
  const setUpEnquiry = (form) => {
    const checks = Object.entries(enquiryRules).map(([name, isValid]) => {
      const field = find(`[name="${name}"]`, form);
      return { field, isValid, error: find(`#${field.id}Error`) };
    });
    const showCheck = ({ field, error, isValid }) => {
      const passed = isValid(field.value);
      error.hidden = passed;
      field.setAttribute('aria-invalid', String(!passed));
      return passed;
    };
    checks.forEach((check) => check.field.addEventListener('input', () => { if (check.field.hasAttribute('aria-invalid')) showCheck(check); }));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const failed = checks.filter((check) => !showCheck(check));
      if (failed.length) { failed[0].field.focus(); return; }
      const data = new FormData(form);
      const message = (data.get('message') || '').trim();
      const lines = [`Hello, I am interested in a ${data.get('homeType')} at the VRAJ and Behede development in Bavdhan.`, '', `Name: ${data.get('name').trim()}`, `Mobile: ${mobileDigits(data.get('phone'))}`];
      if (message) lines.push(`Message: ${message}`);
      lines.push('', 'Please share availability, pricing and a time for a site visit.');
      window.open(`https://wa.me/${salesNumber}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
      find('.enquiryNote', form).textContent = 'WhatsApp should be open in a new tab. Press send there to finish.';
      hasEnquired = true;
    });
  };
  const enquiryForm = find('#enquiryForm');
  const popupForm = find('#popupForm');
  [enquiryForm, popupForm].forEach(setUpEnquiry);

  /* Enquiry popup: opens once per page load */
  const popupDelay = 5000;
  const enquiryPopup = find('#enquiryPopup');
  const openPopup = () => {
    if (hasEnquired) return;
    // Wait while the visitor is in the menu or already filling the main form
    if (menuDrawer.open || menuDrawer.classList.contains('show') || enquiryForm.contains(document.activeElement)) { setTimeout(openPopup, popupDelay); return; }
    enquiryPopup.showModal();
    if (lenis) lenis.stop();
  };
  enquiryPopup.addEventListener('close', () => { if (lenis) lenis.start(); });
  find('#popupClose').addEventListener('click', () => enquiryPopup.close());
  enquiryPopup.addEventListener('pointerdown', (event) => { if (event.target === enquiryPopup) enquiryPopup.close(); });
  // Only the popup may scroll while it is open
  const popupPanel = find('.popupPanel');
  enquiryPopup.addEventListener('wheel', (event) => {
    if (!popupPanel.contains(event.target) || popupPanel.scrollHeight <= popupPanel.clientHeight) event.preventDefault();
  }, { passive: false });
  setTimeout(openPopup, popupDelay);

  /* Go to top, with a ring that shows how far down the page you are */
  const contactDock = find('#contactDock');
  const dockRing = find('.dockRing circle');
  const updateDock = () => {
    contactDock.classList.toggle('isScrolled', scrollY > innerHeight * 0.8);
    dockRing.style.strokeDashoffset = 1 - clamp(scrollY / (document.documentElement.scrollHeight - innerHeight));
  };
  addEventListener('scroll', updateDock, { passive: true });
  findAll('#goTop, .barTop').forEach((button) => button.addEventListener('click', () => goTo(0)));
  // Keep the bar out of the way of the on-screen keyboard
  enquiryForm.addEventListener('focusin', (event) => mobileBar.classList.toggle('isTyping', event.target.matches('input:not([type="radio"]), textarea')));
  enquiryForm.addEventListener('focusout', () => mobileBar.classList.remove('isTyping'));
  updateDock();

  if (!canAnimate) return;

  /* ---------- Motion ---------- */

  /* Pointer parallax: nearer planes travel further */
  if (hasMouse) {
    const planes = findAll('[data-drift]').map((node) => ({
      depth: Number(node.dataset.drift),
      x: gsap.quickTo(node, 'x', { duration: 0.9, ease: 'power3.out' }),
      y: gsap.quickTo(node, 'y', { duration: 0.9, ease: 'power3.out' }),
    }));
    find('.heroSection').addEventListener('pointermove', (event) => {
      const px = event.clientX / innerWidth - 0.5; const py = event.clientY / innerHeight - 0.5;
      planes.forEach((plane) => { plane.x(-px * plane.depth); plane.y(-py * plane.depth * 0.5); });
    });
  }

  /* Hero: planes assemble on load, then the camera pushes through them */
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.heroSky', { opacity: 0, duration: 1.2 }, 0)
    .from('.heroSun', { yPercent: 160, opacity: 0, duration: 1.8 }, 0.1)
    .from('.heroLand img', { yPercent: 22, duration: 1.5 }, 0)
    .from('.heroWord i', { yPercent: 110, duration: 1.3, stagger: 0.06 }, 0.35)
    .from('.heroTowers img', { yPercent: 70, duration: 1.6 }, 0.25)
    .from('.heroBranch img', { xPercent: 60, yPercent: -40, rotate: 12, duration: 1.8 }, 0.3)
    .from('.heroIntro > *', { y: 50, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.9);
  gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: '.heroSection', start: 'top top', end: '+=120%', pin: true, scrub: 0.5 } })
    .to('.heroSky', { yPercent: 14, scale: 1.05 }, 0)
    .to('.heroSun', { y: '-18vh', scale: 1.5 }, 0)
    .to('.heroWord', { y: '-9vh', scale: 1.1 }, 0)
    .to('.heroLand', { scale: 1.35, y: '-4vh' }, 0)
    .to('.heroTowers', { scale: 1.4, xPercent: 5, yPercent: 8 }, 0)
    .to('.heroBranch', { scale: 2.6, xPercent: 60, yPercent: -60, autoAlpha: 0 }, 0)
    .to('.heroShade', { opacity: 0.35 }, 0)
    .to('.heroIntro', { y: -140, autoAlpha: 0, duration: 0.45 }, 0);

  /* About: the photos open up, then drift at different depths */
  gsap.from('.aboutPhoto', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.1, stagger: 0.15, ease: 'power3.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: '.aboutCollage', start: 'top 75%' } });
  gsap.from('.aboutBadge', { scale: 0, duration: 0.8, delay: 0.7, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.aboutCollage', start: 'top 75%' } });
  gsap.from('.aboutText > *', { x: -60, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.aboutText', start: 'top 75%' } });
  const aboutScrub = { trigger: '.aboutSection', start: 'top bottom', end: 'bottom top', scrub: true };
  findAll('.aboutCollage [data-rise]').forEach((node) => {
    const rise = Number(node.dataset.rise) * (phoneLayout.matches ? 0.4 : 1);
    if (rise) gsap.fromTo(node, { y: rise }, { y: -rise, ease: 'none', scrollTrigger: aboutScrub });
    const photo = find('img', node);
    if (photo) gsap.fromTo(photo, { yPercent: -7, scale: 1.16 }, { yPercent: 7, ease: 'none', scrollTrigger: aboutScrub });
  });

  /* Tour: fly through the window of one room into the next scene */
  const tourStage = find('#tourStage');
  const passThrough = (image, natural, hole, focusX) => {
    const w = tourStage.clientWidth; const h = tourStage.clientHeight;
    const scale = Math.max(w / natural.w, h / natural.h);
    const left = (w - natural.w * scale) * focusX; const top = (h - natural.h * scale) * 0.6;
    image.style.objectPosition = `${focusX * 100}% 60%`;
    const x = left + hole.x * scale; const y = top + hole.y * scale;
    image.style.transformOrigin = `${x}px ${y}px`;
    return 1.15 * Math.max((2 * Math.max(x, w - x)) / (hole.w * scale), (2 * Math.max(y, h - y)) / (hole.h * scale));
  };
  const living = find('.tourLiving .tourPhoto');
  const pergola = find('.tourPergola');
  const livingZoom = () => passThrough(living, { w: 1600, h: 896 }, { x: 985, y: 340, w: 240, h: 280 }, 0.6);
  const pergolaZoom = () => passThrough(pergola, { w: 1027, h: 1532 }, { x: 775, y: 885, w: 200, h: 250 }, 0.6);
  livingZoom(); pergolaZoom();
  const captionIn = { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' };
  const captionOut = { autoAlpha: 0, y: -70, duration: 0.3, ease: 'power1.in' };
  gsap.set('.tourWoodland .tourCaption, .tourOutdoor .tourCaption', { autoAlpha: 0, y: 80 });
  gsap.timeline({ scrollTrigger: { trigger: tourStage, start: 'top top', end: '+=480%', pin: true, scrub: 0.5, invalidateOnRefresh: true } })
    .to('.tourLiving .tourCaption', captionOut, 0.25)
    .to(living, { scale: livingZoom, duration: 1.1, ease: 'power2.in' }, 0.35)
    .fromTo('.tourWoodland .tourPhoto', { scale: 1.35 }, { scale: 1, duration: 1.4, ease: 'none' }, 0.2)
    .to('.tourLiving', { autoAlpha: 0, duration: 0.12 }, 1.38)
    .to('.tourWoodland .tourCaption', captionIn, 1.4)
    .to('.tourWoodland .tourCaption', captionOut, 2.1)
    .to('.tourWoodland .tourPhoto', { scale: 1.3, duration: 0.9, ease: 'none' }, 2.1)
    .fromTo('.tourOutdoor', { clipPath: 'inset(100% 38% 0% 38% round 50vw 50vw 0 0)' }, { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0 0)', duration: 0.9, ease: 'power1.inOut' }, 2.15)
    .fromTo(pergola, { yPercent: 12 }, { yPercent: 0, duration: 0.9, ease: 'none' }, 2.15)
    .to('.tourCaptionSky', captionIn, 2.95)
    .to('.tourCaptionSky', captionOut, 3.6)
    .to(pergola, { scale: pergolaZoom, duration: 1.1, ease: 'power2.in' }, 3.65)
    .fromTo('.tourCourt', { scale: 1.35 }, { scale: 1, duration: 1.4, ease: 'none' }, 3.5)
    .to(pergola, { autoAlpha: 0, duration: 0.12 }, 4.68)
    .to('.tourCaptionCourt', captionIn, 4.7)
    .to({}, { duration: 0.4 });

  /* 3D model: one figure per screen of scroll */
  factTrigger = ScrollTrigger.create({
    trigger: '.modelSection', start: 'top top', end: '+=380%', pin: true,
    onUpdate: ({ progress }) => {
      showFact(Math.min(factSteps.length - 1, Math.floor(progress * factSteps.length)));
      if (tower) tower.setLit(clamp(progress * 7, 0.12) * 25);
    },
  });

  /* Location */
  const locationScrub = { trigger: '.locationSection', start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.to(orbit, { turn: 2.6, ease: 'none', onUpdate: drawOrbit, scrollTrigger: locationScrub });
  gsap.to(orbit, { open: 1.4, duration: 1.8, ease: 'power3.out', onUpdate: drawOrbit, scrollTrigger: { trigger: '.locationSection', start: 'top 45%' } });
  gsap.fromTo('.locationWord', { yPercent: 70 }, { yPercent: -45, ease: 'none', scrollTrigger: locationScrub });
  gsap.fromTo('.locationForest', { yPercent: 22, scale: 1.15 }, { yPercent: -4, scale: 1.02, ease: 'none', scrollTrigger: locationScrub });
  gsap.fromTo('.locationSky img', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: locationScrub });
  gsap.from('.airTrack i', { scaleX: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.airScale', start: 'top 92%' } });

  /* Builders: photo, tower and text move at different speeds */
  findAll('.builderPanel').forEach((panel) => {
    const enter = { trigger: panel, start: 'top bottom', end: 'top top', scrub: true };
    gsap.fromTo(find('.builderBack', panel), { yPercent: -14 }, { yPercent: 0, ease: 'none', scrollTrigger: enter });
    gsap.fromTo(find('.builderTower', panel), { yPercent: 26 }, { yPercent: 0, ease: 'none', scrollTrigger: enter });
    gsap.from(findAll('.builderInfo > *', panel), { y: 60, opacity: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: panel, start: 'top 40%' } });
  });
  // Dim with an overlay: animating a CSS filter from "none" starts at black
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.builderBehede', start: 'top bottom', end: 'top top', scrub: true } })
    .fromTo('.builderVraj', { scale: 1 }, { scale: 0.94 }, 0)
    .fromTo('.builderDim', { opacity: 0 }, { opacity: 0.45 }, 0);
  findAll('[data-count]').forEach((node) => {
    const target = Number(node.dataset.count);
    const value = { now: 0 };
    gsap.to(value, { now: target, duration: 1.6, ease: 'power2.out', onUpdate: () => { node.textContent = value.now.toFixed(Number.isInteger(target) ? 0 : 1); }, scrollTrigger: { trigger: node.closest('.builderPanel'), start: 'top 35%', once: true } });
  });

  /* Fleet: figures run past behind the lead tanker as it drives forward */
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.fleetSection', start: 'top top', end: '+=220%', pin: true, scrub: 0.4, invalidateOnRefresh: true } })
    .fromTo('.fleetLine', { x: () => innerWidth * 0.55 }, { x: () => innerWidth - find('.fleetLine').scrollWidth - 40, duration: 1 }, 0)
    .fromTo('.fleetTruck', { scale: 1 }, { scale: 1.16, duration: 1 }, 0)
    .fromTo('.fleetFront', { scale: 1 }, { scale: 1.08, duration: 1 }, 0)
    .fromTo('.fleetSky', { xPercent: 0 }, { xPercent: -8, duration: 1 }, 0);

  /* Landmarks: two rows on a tilted wall, sliding in opposite directions */
  findAll('.landmarkRow').forEach((row, i) => {
    [...row.children].forEach((tile) => { const copy = tile.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); row.append(copy); });
    gsap.fromTo(row, { xPercent: i ? -42 : 0 }, { xPercent: i ? 0 : -42, ease: 'none', scrollTrigger: { trigger: '.landmarkSection', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });
  gsap.fromTo('.landmarkWall', { rotateX: 34, rotateZ: -10 }, { rotateX: 6, rotateZ: -3, ease: 'none', scrollTrigger: { trigger: '.landmarkSection', start: 'top bottom', end: 'center center', scrub: 0.6 } });

  /* Portfolio rail glides in from the side */
  gsap.fromTo('.projectTrack', { x: () => innerWidth * 0.45 }, { x: 0, ease: 'none', onUpdate: updateRail, scrollTrigger: { trigger: '.portfolioSection', start: 'top 90%', end: 'top 5%', scrub: 0.5, invalidateOnRefresh: true } });

  /* Early advantage dial */
  gsap.fromTo(sunDial, { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.earlySection', start: 'top bottom', end: 'top top', scrub: true } });
  gsap.to(dialTurn, {
    rotation: -24 * (earlySteps.length - 1), svgOrigin: '0 0', ease: 'none',
    scrollTrigger: { trigger: '.earlySection', start: 'top top', end: '+=260%', pin: true, scrub: 0.4, onUpdate: ({ progress }) => showEarly(Math.round(progress * (earlySteps.length - 1))) },
  });

  /* Night landscape rises under the invitation */
  const nightScrub = () => ({ trigger: '.registerSection', start: 'top bottom', end: 'bottom bottom', scrub: true });
  gsap.fromTo('.nightSky', { yPercent: -15 }, { yPercent: 0, ease: 'none', scrollTrigger: nightScrub() });
  gsap.fromTo('.nightLand', { yPercent: 25 }, { yPercent: 0, ease: 'none', scrollTrigger: nightScrub() });
  gsap.fromTo('.nightTowerRight', { yPercent: 75 }, { yPercent: 0, ease: 'none', scrollTrigger: nightScrub() });
  gsap.fromTo('.nightTowerLeft', { yPercent: 110 }, { yPercent: 0, ease: 'none', scrollTrigger: nightScrub() });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
