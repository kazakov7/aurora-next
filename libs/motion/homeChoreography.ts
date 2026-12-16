import { useCallback, useEffect, useState } from "react";
import { appleEase } from "./transitions";

/**
 * Home-scoped choreography constants and viewport observer hook.
 * Strictly used for homepage arrival (~1.25s total) and first-in-view section motion.
 */
export const HOME_EASE = appleEase;

export const HOME_VIEWPORT_MARGIN = "0px 0px -36px 0px";

export const HOME_HERO_TIMING = {
  bgSettleDuration: 1.15,
  bgSlideDuration: 0.72,
  navDelay: 0.05,
  navDuration: 0.56,
  eyebrowDelay: 0.14,
  eyebrowDuration: 0.48,
  titleDelay: 0.22,
  titleDuration: 0.64,
  subtitleDelay: 0.36,
  subtitleDuration: 0.56,
  ctaDelay: 0.48,
  ctaDuration: 0.5,
  deckControlsDelay: 0.3,
  deckControlsDuration: 0.46,
  deckCardBaseDelay: 0.34,
  deckCardStep: 0.085,
  deckCardDuration: 0.54,
  searchDelay: 0.46,
  searchDuration: 0.68,
  introSettleMs: 1280,
} as const;

interface UseHomeInViewOptions {
  rootMargin?: string;
  threshold?: number;
  disabled?: boolean;
}

/**
 * Callback-ref IntersectionObserver hook that:
 * - Fires at most once (zero per-scroll React updates).
 * - Works reliably when observed nodes mount asynchronously (late-arriving Apollo data).
 * - Immediately reveals nodes already within the viewport (scroll restoration / fast scroll).
 * - Immediately reveals when reduced motion is enabled (`disabled: true`).
 */
export function useHomeInView<T extends HTMLElement = HTMLDivElement>(
  options: UseHomeInViewOptions = {},
) {
  const {
    rootMargin = HOME_VIEWPORT_MARGIN,
    threshold = 0.01,
    disabled = false,
  } = options;

  const [node, setNode] = useState<T | null>(null);
  const [inView, setInView] = useState<boolean>(disabled);

  const ref = useCallback((element: T | null) => {
    setNode(element);
  }, []);

  useEffect(() => {
    if (disabled) {
      setInView(true);
      return;
    }

    if (!node || inView) return;

    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      setInView(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (
      rect.height > 0 &&
      rect.top < window.innerHeight - 20 &&
      rect.bottom > 0
    ) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled, inView, node, rootMargin, threshold]);

  return { ref, inView: disabled || inView };
}
