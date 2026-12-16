import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  motion,
  useMotionValue,
  useTransform,
  useReducedMotion,
  animate,
  type PanInfo,
  type MotionValue,
} from "motion/react";
import { Destination } from "../../types/destination/destination";
import { getImageUrl } from "../../config";
import { ApolloError } from "@apollo/client";
import { useI18n } from "../../i18n";
import { RevealOnScroll } from "../motion/RevealOnScroll";
import { HOME_EASE, useHomeInView } from "../../motion/homeChoreography";
import LoadingSpinner from "../common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";

interface TrendingDestinationsProps {
  destinations: Destination[];
  loading?: boolean;
  error?: ApolloError;
}

interface CarouselConfig {
  distanceDivisor: number;
  velocityDivisor: number;
  sensitivity: number;
  xMultiplier: number;
  yMultiplier: number;
  rotationMultiplier: number;
  scaleReduction: number;
}

const getCarouselConfig = (width: number): CarouselConfig => {
  if (width < 640) {
    return {
      distanceDivisor: 120,
      velocityDivisor: 500,
      sensitivity: 180,
      xMultiplier: 90,
      yMultiplier: 20,
      rotationMultiplier: 8,
      scaleReduction: 0.06,
    };
  }
  if (width < 1024) {
    return {
      distanceDivisor: 160,
      velocityDivisor: 650,
      sensitivity: 220,
      xMultiplier: 130,
      yMultiplier: 30,
      rotationMultiplier: 10,
      scaleReduction: 0.09,
    };
  }
  return {
    distanceDivisor: 200,
    velocityDivisor: 800,
    sensitivity: 250,
    xMultiplier: 170,
    yMultiplier: 40,
    rotationMultiplier: 12,
    scaleReduction: 0.12,
  };
};

interface DestinationCardProps {
  destination: Destination;
  index: number;
  total: number;
  progress: MotionValue<number>;
  fanProgress: MotionValue<number>;
  config: CarouselConfig;
}

const DestinationCard = ({
  destination,
  index,
  total,
  progress,
  fanProgress,
  config,
}: DestinationCardProps) => {
  const { t } = useI18n();
  const imageUrl =
    getImageUrl(destination.destinationImages?.[0]) ||
    "/img/banner/6487.jpg";
  const stays = destination.destinationProperties ?? 0;
  const tours = destination.destinationTours ?? 0;

  const offset = useTransform(progress, (p) => {
    let diff = (index - p) % total;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  });

  const x = useTransform(
    [offset, fanProgress],
    ([o, f]: number[]) => o * config.xMultiplier * f,
  );
  const rotate = useTransform([offset, fanProgress], ([o, f]: number[]) => {
    const absO = Math.abs(o);
    if (absO < 0.05) return 0;
    return o * config.rotationMultiplier * f;
  });
  const y = useTransform([offset, fanProgress], ([o, f]: number[]) => {
    const absO = Math.abs(o);
    const fanLift = (1 - f) * 26;
    if (absO < 0.05) return fanLift;
    return fanLift + absO * config.yMultiplier * f;
  });
  const scale = useTransform(
    [offset, fanProgress],
    ([o, f]: number[]) =>
      (1 - Math.abs(o) * config.scaleReduction) * (0.9 + 0.1 * f),
  );

  // Keep every visible card opaque. Only fade while wrapping to the other side.
  const edge = Math.max(total / 2, 1);
  const wrapOpacity = useTransform(
    offset,
    [-edge, -edge + 0.5, edge - 0.5, edge],
    [0, 1, 1, 0],
  );
  const cardOpacity = useTransform(
    [wrapOpacity, fanProgress],
    ([wrap, fan]: number[]) => wrap * Math.min(1, fan * 1.5),
  );

  const zIndex = useTransform(offset, (o) =>
    Math.round(100 - Math.abs(o) * 10),
  );

  return (
    <motion.div
      style={{
        x,
        rotate,
        y,
        scale,
        opacity: cardOpacity,
        zIndex,
      }}
      className="stacked-carousel-card"
    >
      {/* Background Image */}
      <img
        src={imageUrl}
        alt={destination.destinationName}
        className="card-bg-image"
      />

      {/* Gradient Overlay for Text Legibility */}
      <div className="card-gradient-overlay" />

      {/* Top Country Badge */}
      <Badge className="card-badge-country">
        <span className="material-symbols-outlined pin-icon">location_on</span>
        {destination.destinationCountry || t("home.trending.global")}
      </Badge>

      {/* Top Left Index */}
      <span className="card-index-chip">
        #{String(index + 1).padStart(2, "0")}
      </span>

      {/* Bottom Content */}
      <div className="card-text-content">
        <motion.h3
          style={{
            opacity: useTransform(offset, [-0.5, 0, 0.5], [0, 1, 0]),
          }}
          className="destination-name"
        >
          {destination.destinationName}
        </motion.h3>

        <motion.div
          style={{
            opacity: useTransform(offset, [-0.5, 0, 0.5], [0, 1, 0]),
          }}
          className="destination-stats"
        >
          <span>{t("home.trending.stays", { count: stays })}</span>
          <span className="dot" aria-hidden="true" />
          <span>{t("home.trending.tours", { count: tours })}</span>
        </motion.div>
      </div>
    </motion.div>
  );
};

const TrendingDestinations = ({
  destinations,
  loading,
  error,
}: TrendingDestinationsProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const scrollProgress = useMotionValue(0);
  const fanProgress = useMotionValue(shouldReduceMotion ? 1 : 0);
  const hasFannedRef = useRef(Boolean(shouldReduceMotion));
  const fanControlsRef = useRef<{ stop: () => void } | null>(null);
  const startProgress = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  const { ref: stageWrapRef, inView: stageInView } =
    useHomeInView<HTMLDivElement>({
      disabled: Boolean(shouldReduceMotion),
    });

  const [windowWidth, setWindowWidth] = useState(1200);
  const [activeIndex, setActiveIndex] = useState(0);

  // Take up to 8 top destinations for smooth stacked experience
  const visibleDestinations = useMemo(
    () => destinations.slice(0, 8),
    [destinations],
  );
  const total = visibleDestinations.length;
  const hasDestinations = total > 0;

  useEffect(() => {
    return () => {
      fanControlsRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (shouldReduceMotion) {
      fanControlsRef.current?.stop();
      hasFannedRef.current = true;
      fanProgress.set(1);
    }
  }, [shouldReduceMotion, fanProgress]);

  // Fan stacked cards open symmetrically from center on first entry into view
  useEffect(() => {
    if (
      shouldReduceMotion ||
      !stageInView ||
      !hasDestinations ||
      hasFannedRef.current
    ) {
      return;
    }
    hasFannedRef.current = true;
    fanControlsRef.current = animate(fanProgress, 1, {
      duration: 0.92,
      ease: HOME_EASE,
    });
  }, [shouldReduceMotion, stageInView, hasDestinations, fanProgress]);

  useEffect(() => {
    setWindowWidth(window.innerWidth);
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const config = useMemo(
    () => getCarouselConfig(windowWidth),
    [windowWidth],
  );

  // Track active center slide index for indicators and action link
  useEffect(() => {
    if (total <= 0) return;
    const syncIndex = (latest: number) => {
      const raw = Math.round(latest) % total;
      const normalized = (raw + total) % total;
      setActiveIndex(normalized);
    };
    syncIndex(scrollProgress.get());
    return scrollProgress.on("change", syncIndex);
  }, [scrollProgress, total]);

  const ensureFanned = useCallback(() => {
    if (fanProgress.get() < 1) {
      fanControlsRef.current?.stop();
      hasFannedRef.current = true;
      fanControlsRef.current = animate(fanProgress, 1, {
        duration: shouldReduceMotion ? 0 : 0.24,
        ease: HOME_EASE,
      });
    }
  }, [fanProgress, shouldReduceMotion]);

  const goToOffset = useCallback(
    (target: number) => {
      ensureFanned();
      animate(scrollProgress, target, {
        type: "spring",
        stiffness: 200,
        damping: 30,
        mass: 1,
      });
    },
    [ensureFanned, scrollProgress],
  );

  const handlePrev = useCallback(() => {
    goToOffset(Math.round(scrollProgress.get()) - 1);
  }, [goToOffset, scrollProgress]);

  const handleNext = useCallback(() => {
    goToOffset(Math.round(scrollProgress.get()) + 1);
  }, [goToOffset, scrollProgress]);

  const handleGoToIndex = useCallback(
    (targetIndex: number) => {
      if (total <= 0) return;
      const current = scrollProgress.get();
      const currentNorm = ((Math.round(current) % total) + total) % total;
      let diff = targetIndex - currentNorm;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      goToOffset(Math.round(current) + diff);
    },
    [goToOffset, scrollProgress, total],
  );

  const handleDragStart = () => {
    ensureFanned();
    startProgress.current = scrollProgress.get();
    isDraggingRef.current = false;
  };

  const handleDrag = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 6 || Math.abs(info.offset.y) > 6) {
      isDraggingRef.current = true;
    }
    const delta = -info.delta.x / config.sensitivity;
    scrollProgress.set(scrollProgress.get() + delta);
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const dragDistance = info.offset.x;
    const velocity = info.velocity.x;

    // Detect tap / click instead of drag
    if (!isDraggingRef.current && Math.abs(dragDistance) < 6) {
      const container = containerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        const clickRatio = (info.point.x - rect.left) / rect.width;
        if (clickRatio < 0.28) {
          handlePrev();
          return;
        } else if (clickRatio > 0.72) {
          handleNext();
          return;
        } else {
          // Clicked center card - navigate to active destination
          const currentDest = visibleDestinations[activeIndex];
          if (currentDest?._id) {
            router.push({
              pathname: "/destination/detail",
              query: { id: currentDest._id },
            });
            return;
          }
        }
      }
    }

    const distanceShift = -dragDistance / config.distanceDivisor;
    const velocityShift = -velocity / config.velocityDivisor;

    let totalShift = Math.round(distanceShift + velocityShift);
    totalShift = Math.max(-3, Math.min(3, totalShift));

    const target = Math.round(startProgress.current) + totalShift;
    goToOffset(target);
  };

  const activeDestination = visibleDestinations[activeIndex];

  return (
    <section className="trending-destinations-section">
      <div className="section-container">
        <RevealOnScroll distance={22} duration={0.62}>
          <div className="section-header">
            <div>
              <span className="section-tag">{t("home.trending.eyebrow")}</span>
              <h2 className="section-title">{t("home.trending.title")}</h2>
            </div>
            <Link href="/destination" className="section-link">
              <span>{t("home.trending.exploreAll")}</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
          </div>
        </RevealOnScroll>

        {loading ? (
          <p className="bento-empty-state">{t("home.trending.loading")}</p>
        ) : null}

        {!loading && error ? (
          <p className="bento-empty-state">
            {t("home.trending.unavailable")}
          </p>
        ) : null}

        {loading && total === 0 ? (
          <div
            style={{
              minHeight: "360px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LoadingSpinner size="lg" label={t("common.loading")} />
          </div>
        ) : total > 0 ? (
          <div ref={stageWrapRef} className="stacked-carousel-wrapper">
            {/* 3D Stacked Deck Stage */}
            <div ref={containerRef} className="carousel-stage">
              {/* Drag & Click Interaction Surface */}
              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragStart={handleDragStart}
                onDrag={handleDrag}
                onDragEnd={handleDragEnd}
                className="carousel-drag-surface"
              />

              {/* Stacked Cards */}
              {visibleDestinations.map((destination, i) => (
                <DestinationCard
                  key={destination._id || i}
                  destination={destination}
                  index={i}
                  total={total}
                  progress={scrollProgress}
                  fanProgress={fanProgress}
                  config={config}
                />
              ))}
            </div>

            {/* Navigation and Active Destination Action */}
            <motion.div
              className="carousel-bottom-nav"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
              animate={
                stageInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }
              }
              transition={{
                duration: shouldReduceMotion ? 0 : 0.52,
                delay: shouldReduceMotion ? 0 : 0.26,
                ease: HOME_EASE,
              }}
            >
              <button
                type="button"
                onClick={handlePrev}
                className="nav-btn"
                aria-label="Previous destination"
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>

              {activeDestination?._id && (
                <Link
                  href={{
                    pathname: "/destination/detail",
                    query: { id: activeDestination._id },
                  }}
                  className="active-card-cta"
                >
                  <span>
                    {t("home.trending.exploreAll")} {activeDestination.destinationName}
                  </span>
                  <span className="material-symbols-outlined cta-arrow">
                    arrow_forward
                  </span>
                </Link>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="nav-btn"
                aria-label="Next destination"
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </motion.div>

            {/* Pagination Indicators */}
            {total > 1 && (
              <motion.div
                className="carousel-indicators"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={
                  stageInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
                }
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.46,
                  delay: shouldReduceMotion ? 0 : 0.34,
                  ease: HOME_EASE,
                }}
              >
                {visibleDestinations.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleGoToIndex(idx)}
                    className={`indicator-pill ${
                      idx === activeIndex ? "active" : ""
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </motion.div>
            )}
          </div>
        ) : null}

        {!loading && !error && destinations.length === 0 ? (
          <p className="bento-empty-state">{t("home.trending.empty")}</p>
        ) : null}
      </div>
    </section>
  );
};

export default TrendingDestinations;
