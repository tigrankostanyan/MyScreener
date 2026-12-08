import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

interface ScrollRevealRiseProps {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  tilt?: number;
}

export function ScrollRevealRise({
  children,
  className = '',
  distance = 48,
}: ScrollRevealRiseProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 96%', 'start 46%'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [distance, 0], { ease: easeOutCubic });
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1], { ease: easeOutCubic });
  const opacity = useTransform(scrollYProgress, [0, 0.8], [0, 1], { ease: easeOutCubic });

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{
          y,
          scale,
          opacity,
          willChange: 'transform, opacity',
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ScrollSplitRowProps {
  left: React.ReactNode;
  right: React.ReactNode;
  className?: string;
}

export function ScrollSplitRow({ left, right, className = '' }: ScrollSplitRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 96%', 'end 10%'],
  });

  const leftX = useTransform(scrollYProgress, [0, 0.36, 0.72, 1], [-42, 0, 0, -26]);
  const leftY = useTransform(scrollYProgress, [0, 0.36, 0.72, 1], [54, 0, 0, -32]);
  const leftOpacity = useTransform(scrollYProgress, [0, 0.28, 0.78, 1], [0, 1, 1, 0.45]);

  const rightX = useTransform(scrollYProgress, [0, 0.38, 0.72, 1], [48, 0, 0, 30]);
  const rightY = useTransform(scrollYProgress, [0, 0.38, 0.72, 1], [68, 0, 0, -24]);
  const rightScale = useTransform(scrollYProgress, [0, 0.38, 0.72, 1], [0.92, 1, 1, 0.96]);
  const rightRotateX = useTransform(scrollYProgress, [0, 0.38], [10, 0], { ease: easeOutCubic });
  const rightOpacity = useTransform(scrollYProgress, [0, 0.3, 0.78, 1], [0, 1, 1, 0.45]);

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{
          x: leftX,
          y: leftY,
          opacity: leftOpacity,
          willChange: 'transform, opacity',
        }}
        className="lg:col-span-5 lg:pr-10"
      >
        {left}
      </motion.div>

      <div style={{ perspective: '1200px' }} className="lg:col-span-7">
        <motion.div
          style={{
            x: rightX,
            y: rightY,
            scale: rightScale,
            rotateX: rightRotateX,
            opacity: rightOpacity,
            transformOrigin: '50% 100%',
            willChange: 'transform, opacity',
          }}
        >
          {right}
        </motion.div>
      </div>
    </div>
  );
}
