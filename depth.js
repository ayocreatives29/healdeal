/* One viewport observer per screen. Only the hero and three stacked cards
   need per-frame geometry. Ordinary content is visible without JS. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let root, observer, frame, hero, stack = [];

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
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  window.depthScan = function scan(view) {
    observer?.disconnect();
    document.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    cancelAnimationFrame(frame);
    frame = 0;
    root = view;
    hero = root?.querySelector('.baptism');
    stack = [...(root?.querySelectorAll('.anoint-step') || [])];
    if (!root || motion.matches) return;
    if (hero || stack.length) {
      document.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      schedule();
    }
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
