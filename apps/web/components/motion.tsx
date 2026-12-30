'use client';

import { MotionConfig, useReducedMotion, useSpring, useTransform, motion, type Transition, type Variants } from 'motion/react';
import { useEffect, type ReactNode } from 'react';

export const SPRING: Transition = { type: 'spring', visualDuration: 0.45, bounce: 0.18 };

/** Sections rise into place one after another when the page opens. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: SPRING },
};
export const cascade: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.07 } } };

/** Turns movement off for visitors whose system asks for less of it. */
export function Motion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** A number that glides to each new value. Screen readers get only the real one. */
export function GlidingNumber({ value, format }: { value: number; format: (value: number) => string }) {
  const still = useReducedMotion();
  const spring = useSpring(0, { visualDuration: 0.5, bounce: 0 });
  const text = useTransform(spring, (v) => format(Math.max(0, v)));
  useEffect(() => {
    if (still) spring.jump(value);
    else spring.set(value);
  }, [spring, still, value]);
  return (
    <>
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="visually-hidden">{format(value)}</span>
    </>
  );
}
