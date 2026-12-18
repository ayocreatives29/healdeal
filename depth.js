/* One viewport observer per screen. Only the hero and three stacked cards
   need per-frame geometry. Ordinary content is visible without JS. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const THRESHOLD = 260;
  const PULL_THRESHOLD = 96;
  let root, observer, frame, hero, stack = [], bridge;
  // Survive route transitions so leftover scroll momentum cannot re-trigger on arrival.
  let flowCooldownUntil = 0, lastScrollMoveAt = 0;
  let charge = 0, decayTimer = 0;
  let touchStartX = 0, touchStartY = 0, touchStartTime = 0;
  let pullStartY = null, touchFlow = 0, touchActive = false;

  function atBottom() {
    const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    return maxY > 40 && scrollY >= maxY - 6;
  }

  function resetFlow() {
    clearTimeout(decayTimer);
    decayTimer = 0;
    charge = 0;
    touchFlow = 0;
    bridge?.classList.remove('charging');
    bridge?.style.setProperty('--flow', '0');
  }

  function triggerFlow(targetHash, navKind) {
    resetFlow();
    flowCooldownUntil = performance.now() + 800;
    bridge?.classList.add('releasing');
    window.flowToTab?.(targetHash, navKind);
  }

  function draw() {
    frame = 0;
    const progress = hero ? Math.min(1, Math.max(0, scrollY / hero.offsetHeight)) : 0;
    const boxes = stack.map(card => card.getBoundingClientRect());
    hero?.style.setProperty('--sp', progress.toFixed(3));
    stack.forEach((card, i) => {
      const a = boxes[i], b = boxes[i + 1];
      const cover = b ? Math.min(1, Math.max(0, (a.bottom - b.top) / a.height)) : 0;
      card.style.setProperty('--cover', cover.toFixed(3));
    });
    const doc = document.documentElement;
    const maxY = Math.max(0, doc.scrollHeight - innerHeight);
    const sp = maxY > 40 ? Math.min(1, Math.max(0, scrollY / maxY)) : 0;
    doc.style.setProperty('--scroll-p', sp.toFixed(4));
    doc.classList.toggle('has-scroll', maxY > 40);
    if (bridge) {
      const rect = bridge.getBoundingClientRect();
      const inView = Math.min(1, Math.max(0, (innerHeight - rect.top) / Math.max(120, rect.height * 0.75)));
      bridge.style.setProperty('--bridge-in', inView.toFixed(3));
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function onScroll() {
    lastScrollMoveAt = performance.now();
    schedule();
    if (!atBottom() && (charge > 0 || touchFlow > 0)) resetFlow();
  }

  function onWheel(e) {
    const now = performance.now();
    if (!bridge || now < flowCooldownUntil) return;
    if (e.deltaY > 0 && atBottom() && now - lastScrollMoveAt > 120) {
      charge = Math.min(THRESHOLD, charge + Math.min(e.deltaY, 110));
      bridge.style.setProperty('--flow', (charge / THRESHOLD).toFixed(3));
      bridge.classList.add('charging');
      clearTimeout(decayTimer);
      decayTimer = setTimeout(resetFlow, 380);
      if (charge >= THRESHOLD) triggerFlow(bridge.dataset.flowTo, 'flow-next');
    } else if (e.deltaY < 0 && charge > 0) {
      resetFlow();
    }
  }

  function onTouchStart(e) {
    if (e.touches && e.touches.length !== 1) {
      pullStartY = null;
      touchActive = false;
      return;
    }
    const t = e.touches?.[0] || e.changedTouches?.[0];
    if (!t) return;
    touchActive = true;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchStartTime = performance.now();
    pullStartY = bridge && atBottom() ? t.clientY : null;
    touchFlow = 0;
  }

  function onTouchMove(e) {
    if (e.touches && e.touches.length !== 1) {
      pullStartY = null;
      if (touchFlow > 0) resetFlow();
      return;
    }
    if (!bridge) return;
    const t = e.touches?.[0] || e.changedTouches?.[0];
    if (!t) return;
    if (pullStartY !== null && atBottom()) {
      const pull = pullStartY - t.clientY;
      if (pull > 12) {
        touchFlow = Math.min(1, (pull - 12) / PULL_THRESHOLD);
        bridge.style.setProperty('--flow', touchFlow.toFixed(3));
        bridge.classList.add('charging');
      } else if (touchFlow > 0) {
        resetFlow();
      }
    } else if (touchFlow > 0) {
      resetFlow();
    }
  }

  function onTouchEnd(e) {
    const now = performance.now();
    if (bridge && touchFlow >= 0.85 && now >= flowCooldownUntil) {
      touchActive = false;
      pullStartY = null;
      triggerFlow(bridge.dataset.flowTo, 'flow-next');
      return;
    }
    if (touchFlow > 0) resetFlow();
    pullStartY = null;
    if (!touchActive) return;
    touchActive = false;
    if (e.touches && e.touches.length > 0) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    if (e.target?.closest?.('.filter-bar, .emo-tabs, input, textarea, select, button, a')) return;
    if (location.hash !== '' && location.hash !== '#/today' && location.hash !== '#/meditate') return;
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (now - touchStartTime < 500 && Math.abs(dx) > 76 && Math.abs(dx) > Math.abs(dy) * 1.9 && now >= flowCooldownUntil) {
      if (dx < 0 && location.hash !== '#/meditate') window.flowToTab?.('#/meditate', 'forward');
      if (dx > 0 && location.hash === '#/meditate') window.flowToTab?.('#/today', 'back');
    }
  }

  window.depthScan = function scan(view) {
    observer?.disconnect();
    observer = null;
    document.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('wheel', onWheel);
    root?.removeEventListener('touchstart', onTouchStart);
    root?.removeEventListener('touchmove', onTouchMove);
    root?.removeEventListener('touchend', onTouchEnd);
    cancelAnimationFrame(frame);
    frame = 0;
    resetFlow();
    pullStartY = null;
    touchActive = false;
    root = view;
    hero = root?.querySelector('.baptism');
    stack = [...(root?.querySelectorAll('.anoint-step') || [])];
    bridge = root?.querySelector('.flow-bridge[data-flow-to]');
    if (!root || motion.matches) {
      document.documentElement.style.setProperty('--scroll-p', '0');
      document.documentElement.classList.remove('has-scroll');
      return;
    }
    document.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    if (bridge) window.addEventListener('wheel', onWheel, { passive: true });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: true });
    root.addEventListener('touchend', onTouchEnd, { passive: true });
    draw();
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver((entries, io) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        // Restored scroll positions and above-the-fold controls appear instantly.
        if (entry.boundingClientRect.top > innerHeight * .74)
          entry.target.classList.add('rise-in');
      }
    });
    root.querySelectorAll('.today-page > .card, .welcome > *, .sermon, .list > .card')
      .forEach(el => observer.observe(el));
  };
  motion.addEventListener('change', () => window.depthScan(root));
})();
