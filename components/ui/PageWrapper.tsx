"use client";

import { motion } from "framer-motion";
import { pageEnter } from "@/lib/motion";

/** Wraps a page's content with a fade+slide enter animation. */
export function PageWrapper({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={pageEnter.initial}
      animate={pageEnter.animate}
      transition={pageEnter.transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}
