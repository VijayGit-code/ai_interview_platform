import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

/** Animates from 0 → target over `duration` seconds. */
export function useAnimatedCounter(target: number, duration = 1.2) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const controls = animate(0, target, { duration, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [target, duration]);
  return value;
}
