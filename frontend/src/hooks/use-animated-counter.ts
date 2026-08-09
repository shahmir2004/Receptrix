import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

/**
 * Counts a figure up as a visual effect only.
 *
 * State is seeded at `target`, never 0. The count-up is decoration on top of a
 * value that is already correct — if the animation never runs (background tab,
 * reduced motion, slow hydration, SSR) the final figure is what renders. It
 * used to initialise at 0, which printed "recovering the $0 a year most
 * practices lose to voicemail" — copy that argued against the product.
 */
export function useAnimatedCounter<T extends HTMLElement = HTMLSpanElement>(
  target: number,
  duration = 800
) {
  const [count, setCount] = useState(target);
  const ref = useRef<T>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isInView || hasAnimated.current) return;
    hasAnimated.current = true;

    // Nothing to animate into view of, or the user asked for stillness — leave
    // the seeded final value on screen and never schedule a frame.
    if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const startTime = performance.now();

    function update(currentTime: number) {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
  }, [isInView, target, duration]);

  return { count, ref };
}
