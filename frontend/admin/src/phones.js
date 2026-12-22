// Landing page phone carousel: turns by itself, and follows a finger (or mouse) dragged sideways.
// All the drawing is CSS (styles.css, .phones): this file only moves --a, the carousel angle,
// and marks which phone is in front (.is-front) so its screen scrolls and its caption lights up.
const box = document.querySelector('.phones');

if (box) {
  const STEP = 120; // three phones on a circle
  const REST = 5500; // ms between turns
  const slots = [...box.querySelectorAll('.phone-slot')];
  const labels = [...document.querySelectorAll('.phones-label')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  let angle = 0;
  let timer = 0;
  let hovered = false;
  let visible = true;
  let drag = null;

  // The phone with data-i = i is in front when angle + i x 120 is a whole turn
  const frontAt = (deg) => ((-Math.round(deg / STEP) % 3) + 4) % 3 - 1;

  const mark = (front) => {
    for (const s of slots) s.classList.toggle('is-front', +s.dataset.i === front);
    for (const l of labels) l.setAttribute('aria-pressed', String(+l.dataset.i === front));
  };

  const setAngle = (deg) => box.style.setProperty('--a', `${deg}deg`);

  const schedule = () => {
    clearTimeout(timer);
    if (!still.matches && !hovered && visible && !drag && !document.hidden) {
      timer = setTimeout(() => turnTo(Math.round(angle / STEP) + 1), REST);
    }
  };

  // spin: how long the turn takes (a flick lands faster than the slow automatic turn)
  function turnTo(k, spin = '1.4s') {
    angle = k * STEP;
    box.style.setProperty('--spin', spin);
    setAngle(angle);
    mark(frontAt(angle));
    schedule();
  }

  // Captions are buttons: tap one to bring its phone to the front by the shortest way
  for (const l of labels) {
    l.addEventListener('click', () => {
      const k0 = Math.round(angle / STEP);
      const k = [k0, k0 + 1, k0 - 1].find((n) => frontAt(n * STEP) === +l.dataset.i);
      turnTo(k, '0.9s');
    });
  }

  // Dragging. touch-action: pan-y in the CSS leaves vertical swipes to the page,
  // so only sideways moves reach here and the page still scrolls normally.
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x0: e.clientX, a0: angle, moved: false, x: e.clientX, t: e.timeStamp, v: 0 };
    clearTimeout(timer);
  });

  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      box.setPointerCapture(e.pointerId);
      box.classList.add('is-dragging');
    }
    // Dragging across half the carousel turns it one phone
    angle = drag.a0 + (dx / (box.clientWidth * 0.5)) * STEP;
    setAngle(angle);
    mark(frontAt(angle));
    const dt = e.timeStamp - drag.t;
    if (dt > 0) drag.v = 0.8 * ((e.clientX - drag.x) / dt) + 0.2 * drag.v;
    drag.x = e.clientX;
    drag.t = e.timeStamp;
  });

  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, a0, v } = drag;
    drag = null;
    if (!moved) return schedule();
    box.classList.remove('is-dragging');
    // A flick carries on a little, then lands on the nearest phone (at most one phone per swipe)
    const thrown = angle + ((v * 180) / (box.clientWidth * 0.5)) * STEP;
    const k0 = Math.round(a0 / STEP);
    const k = Math.max(k0 - 1, Math.min(k0 + 1, Math.round(thrown / STEP)));
    turnTo(k, '0.7s');
  };
  box.addEventListener('pointerup', release);
  box.addEventListener('pointercancel', release);

  // A mouse resting on the phones pauses the turning, so the screen can be read
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; clearTimeout(timer); } });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovered = false; schedule(); } });

  // No turning while the phones are off screen or the tab is hidden
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(box);
  document.addEventListener('visibilitychange', schedule);
  still.addEventListener('change', schedule);

  mark(0);
  schedule();
}
