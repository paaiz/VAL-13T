"use client";

import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  value: number;
  suffix?: string;
  duration?: number;
}

export default function CountUp({ value, suffix = "", duration = 900 }: CountUpProps) {
  const [display, setDisplay] = useState(value);
  const prevValueRef = useRef<number>(0);
  const hasAnimatedRef = useRef<boolean>(false);

  useEffect(() => {
    const startVal = hasAnimatedRef.current ? prevValueRef.current : 0;
    hasAnimatedRef.current = true;
    const endVal = value;
    prevValueRef.current = endVal;

    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return (
    <span className="tabular-nums">
      {display.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}
