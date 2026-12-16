import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { appleEase, durations } from "../../motion/transitions";

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  distance?: number;
  scale?: number;
  duration?: number;
}

export const StaggerItem = ({
  children,
  className,
  style,
  distance = 18,
  scale = 1,
  duration = durations.reveal,
}: StaggerItemProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: {
          opacity: shouldReduceMotion ? 1 : 0,
          y: shouldReduceMotion ? 0 : distance,
          scale: shouldReduceMotion ? 1 : scale,
        },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: shouldReduceMotion ? 0 : duration,
            ease: appleEase,
          },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
};

export default StaggerItem;
