// Smooth, GSAP-style motion for phones using the browser's own animation engine, so there is no library to download.
// Computers, and people who turn animations off, get the page without it.
export const canFlow = () => matchMedia('(max-width: 767px) and (prefers-reduced-motion: no-preference)').matches;

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'; // quick start, long soft landing
const waiting = new Map();
let observer;

function onSeen(entries) {
  let turn = 0;
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    const ready = waiting.get(target);
    if (ready && isIntersecting) {
      ready.effect.updateTiming({ delay: turn++ * 70 }); // cards that arrive together follow one another
      ready.play();
      waiting.delete(target);
      observer.unobserve(target);
    } else if (!ready && !isIntersecting && boundingClientRect.top >= innerHeight) {
      // Still below the screen: hold it at its starting point. Anything already visible is never hidden.
      const move = target.animate(
        [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
        { duration: 600, easing: EASE, fill: 'backwards' },
      );
      move.pause();
      waiting.set(target, move);
    } else if (!ready) {
      observer.unobserve(target);
    }
  }
}

// Use as <article ref={reveal}>: the card glides up when it scrolls into view
export function reveal(el) {
  if (!el || !canFlow()) return undefined;
  if (!observer) {
    observer = new IntersectionObserver(onSeen, { rootMargin: '0px 0px -8% 0px' });
    addEventListener('beforeprint', () => waiting.forEach((move) => move.finish())); // never print blank cards
  }
  observer.observe(el);
  return () => {
    observer.unobserve(el);
    waiting.delete(el);
  };
}

// The new tab comes in from the side you moved towards (1 = right, -1 = left)
export function slideIn(el, direction) {
  if (!canFlow()) return;
  el.animate(
    [{ opacity: 0, transform: `translateX(${direction * 40}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 450, easing: EASE },
  );
}
