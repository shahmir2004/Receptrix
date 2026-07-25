import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

export function useAnimatedCounter<T extends HTMLElement = HTMLSpanElement>(
  target: number,
  duration = 800
) {
  const [count, setCount] = useState(0);
  const ref = useRef<T>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isInView || hasAnimated.current) return;
    hasAnimated.current = true;

    const start = 0;
    const diff = target - start;
    const startTime = performance.now();

    function update(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
  }, [isInView, target, duration]);

  return { count, ref };
}
