// ─── Animation presets — Récurrence design system ───────────────────────────
// Adapté au design system existant (#5865F2, bento cards, iOS-inspired)

export const spring = {
  smooth:  { type: "spring" as const, damping: 30, stiffness: 200 },
  gentle:  { type: "spring" as const, damping: 20, stiffness: 120 },
  snappy:  { type: "spring" as const, damping: 25, stiffness: 400 },
  bouncy:  { type: "spring" as const, damping: 12, stiffness: 200 },
};

export const ease = {
  out: [0.16, 1, 0.3, 1] as const,
  in:  [0.4, 0, 1, 1] as const,
};

// ─── Page enter ─────────────────────────────────────────────────────────────

export const pageEnter = {
  initial:    { opacity: 0, y: 12 },
  animate:    { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: ease.out },
};

// ─── Section reveal (scroll-based feel) ─────────────────────────────────────

export const sectionReveal = {
  initial:    { opacity: 0, y: 8 },
  animate:    { opacity: 1, y: 0 },
  transition: { duration: 0.25, ease: ease.out },
};

// ─── Stagger list container ──────────────────────────────────────────────────

export const listContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.04, delayChildren: 0.04 },
  },
};

export const listItem = {
  hidden: { opacity: 0, y: 6 },
  show:   { opacity: 1, y: 0, transition: spring.smooth },
};

// ─── Card hover (lift) ───────────────────────────────────────────────────────

export const cardHover = {
  whileHover: { y: -2, boxShadow: "0 8px 24px rgba(28,28,30,0.10)" },
  transition:  spring.smooth,
};

// ─── Modal overlay ───────────────────────────────────────────────────────────

export const overlayVariants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1 },
  exit:    { opacity: 0 },
};

export const modalVariants = {
  hidden:  { opacity: 0, scale: 0.97, y: 8 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit:    { opacity: 0, scale: 0.97, y: 8 },
};

// ─── Slide in from bottom (drawer / sheet) ───────────────────────────────────

export const drawerVariants = {
  hidden:  { opacity: 0, y: "100%" },
  visible: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: "100%" },
};

// ─── Fade (simple) ───────────────────────────────────────────────────────────

export const fadeVariants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1 },
  exit:    { opacity: 0 },
};

// ─── KPI number counter ───────────────────────────────────────────────────────

export const kpiReveal = {
  initial:    { opacity: 0, scale: 0.92 },
  animate:    { opacity: 1, scale: 1 },
  transition: { ...spring.snappy, delay: 0.1 },
};
