import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import GroupIcon from "@mui/icons-material/Group";
import SearchIcon from "@mui/icons-material/Search";
import ApartmentIcon from "@mui/icons-material/Apartment";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { PropertyType } from "../../enums/property.enum";
import { Direction } from "../../enums/common.enum";
import { PropertiesInquiry } from "../../types/property/property.input";
import usePropertyCities from "../../hooks/usePropertyCities";
import { sweetMixinErrorAlert } from "../../sweetAlert";
import { useI18n } from "../../i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { appleEase } from "../../motion/transitions";
import { HOME_EASE, HOME_HERO_TIMING } from "../../motion/homeChoreography";
import useDeviceDetect from "../../hooks/useDeviceDetect";
import {
  getCachedHeroImageSync,
  warmHeroImageCache,
} from "../../utils/heroImageCache";

interface HeroSlide {
  id: string;
  title: string;
  country: string;
  description: string;
  image: string;
}

const STAY_TYPES: PropertyType[] = [
  PropertyType.HOTEL,
  PropertyType.RESORT,
  PropertyType.VILLA,
  PropertyType.APARTMENT,
];

const FIGMA_SLIDES: HeroSlide[] = [
  {
    id: "figma-hallstatt",
    title: "Hallstatt",
    country: "Austria",
    description:
      "Lantern-lit alpine chalets reflected in dark emerald waters beneath towering Salzkammergut mountain walls.",
    image: "/img/hero-slides/slide-4.jpg?v=user5",
  },
  {
    id: "figma-bukchon",
    title: "Bukchon Hanok",
    country: "South Korea",
    description:
      "Centuries-old tiled courtyards framing N Seoul Tower, boutique hanok stays, and quiet tea houses in central Seoul.",
    image: "/img/hero-slides/slide-6.jpg?v=user9",
  },
  {
    id: "figma-sanfrancisco",
    title: "San Francisco",
    country: "United States",
    description:
      "Golden Gate twilight views from the Marin Headlands, bayfront hotels, and scenic Pacific coastal drives.",
    image: "/img/hero-slides/slide-8.jpg?v=user9",
  },
  {
    id: "figma-glass-lake",
    title: "Glass Lake, Dolomites",
    country: "Italy",
    description:
      "Rowing across emerald glacial waters beneath sunlit alpine cliffs at Pragser Wildsee in South Tyrol.",
    image: "/img/hero-slides/slide-9.jpg?v=user9",
  },
];

const Hero = () => {
  const router = useRouter();
  const device = useDeviceDetect();
  const shouldReduceMotion = useReducedMotion();
  const { t, tEnum } = useI18n();

  const [type, setType] = useState<PropertyType | "">("");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(2);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const [openType, setOpenType] = useState(false);
  const [openLocation, setOpenLocation] = useState(false);
  const [openGuests, setOpenGuests] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasSlideChanged, setHasSlideChanged] = useState(false);
  const [introSettled, setIntroSettled] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const pauseOnHover = device === "desktop" && isHovered;
  const [isHeroInView, setIsHeroInView] = useState(true);
  const [cachedImages, setCachedImages] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      FIGMA_SLIDES.map((s) => [s.image, getCachedHeroImageSync(s.image)]),
    ),
  );
  const [mountedBgIds, setMountedBgIds] = useState<Record<string, boolean>>(() => ({
    [FIGMA_SLIDES[0].id]: true,
  }));

  const heroRef = useRef<HTMLElement>(null);
  const typeRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);
  const guestsRef = useRef<HTMLDivElement>(null);
  const checkInInputRef = useRef<HTMLInputElement>(null);
  const checkOutInputRef = useRef<HTMLInputElement>(null);

  const { cities: locationOptions, loading: citiesLoading, error: citiesError } =
    usePropertyCities(openLocation);
  const nextDay = Date.parse(checkIn) + 86_400_000;
  const minCheckOut = Number.isFinite(nextDay) && nextDay <= Date.parse("9999-12-31")
    ? new Date(nextDay).toISOString().slice(0, 10)
    : undefined;

  const slides: HeroSlide[] = FIGMA_SLIDES;

  const totalSlides = slides.length;
  const safeIndex = ((activeIndex % totalSlides) + totalSlides) % totalSlides;
  const activeSlide = slides[safeIndex];

  /** Ordered visible cards for the right-hand Figma deck: [active, next1, next2, next3] */
  const visibleDeck = useMemo(() => {
    const count = Math.min(4, totalSlides);
    const items: Array<{ slide: HeroSlide; slideIndex: number; slot: number }> = [];
    for (let slot = 0; slot < count; slot++) {
      const slideIndex = (safeIndex + slot) % totalSlides;
      items.push({ slide: slides[slideIndex], slideIndex, slot });
    }
    return items;
  }, [slides, safeIndex, totalSlides]);

  /** Warm persistent browser CacheStorage + pre-decode all slide images once */
  useEffect(() => {
    const urls = slides.map((s) => s.image);
    return warmHeroImageCache(urls, (originalUrl, resolvedUrl) => {
      setCachedImages((prev) =>
        prev[originalUrl] === resolvedUrl
          ? prev
          : { ...prev, [originalUrl]: resolvedUrl },
      );
      const matched = slides.find((s) => s.image === originalUrl);
      if (matched) {
        setMountedBgIds((prev) =>
          prev[matched.id] ? prev : { ...prev, [matched.id]: true },
        );
      }
    });
  }, [slides]);

  /** Ensure active slide background stays mounted once visited */
  useEffect(() => {
    setMountedBgIds((prev) =>
      prev[activeSlide.id] ? prev : { ...prev, [activeSlide.id]: true },
    );
  }, [activeSlide.id]);

  /** Mark intro settled once initial ~1.3s arrival finishes so hover/slide transitions have 0 delay */
  useEffect(() => {
    if (shouldReduceMotion || hasSlideChanged) {
      setIntroSettled(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setIntroSettled(true);
    }, HOME_HERO_TIMING.introSettleMs);
    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion, hasSlideChanged]);

  /** Pause auto-rotation when Hero leaves the viewport, resume when it returns */
  useEffect(() => {
    const heroNode = heroRef.current;
    if (!heroNode || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroInView(entry.isIntersecting && entry.intersectionRatio >= 0.05);
      },
      { threshold: 0.05 },
    );

    observer.observe(heroNode);
    return () => observer.disconnect();
  }, []);

  /** Auto-rotate slides smoothly unless offscreen, hovered/paused, or search dropdown open */
  useEffect(() => {
    if (
      shouldReduceMotion ||
      pauseOnHover ||
      !isHeroInView ||
      openType ||
      openLocation ||
      openGuests ||
      totalSlides <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHasSlideChanged(true);
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [
    shouldReduceMotion,
    pauseOnHover,
    isHeroInView,
    openType,
    openLocation,
    openGuests,
    totalSlides,
  ]);

  /** Close search dropdowns on outside click */
  useEffect(() => {
    const clickHandler = (event: MouseEvent) => {
      if (typeRef.current && !typeRef.current.contains(event.target as Node)) {
        setOpenType(false);
      }
      if (
        locationRef.current &&
        !locationRef.current.contains(event.target as Node)
      ) {
        setOpenLocation(false);
      }
      if (
        guestsRef.current &&
        !guestsRef.current.contains(event.target as Node)
      ) {
        setOpenGuests(false);
      }
    };

    document.addEventListener("mousedown", clickHandler);
    return () => document.removeEventListener("mousedown", clickHandler);
  }, []);

  /** HANDLERS */
  const handlePrevSlide = () => {
    setHasSlideChanged(true);
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNextSlide = () => {
    setHasSlideChanged(true);
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  const handleSelectCard = (slideIndex: number) => {
    if (slideIndex !== safeIndex) {
      setHasSlideChanged(true);
    }
    setActiveIndex(slideIndex);
  };

  const handleCheckInChange = (value: string) => {
    setCheckIn(value);
    if (!value || (checkOut && (device === "mobile" || value >= checkOut))) {
      setCheckOut("");
    }
  };

  const handleCheckOutChange = (value: string) => {
    setCheckOut(value && checkIn && value <= checkIn ? "" : value);
  };

  const openMobileDatePicker = (input: HTMLInputElement | null) => {
    if (!input) return;
    try {
      if (input.showPicker) input.showPicker();
      else input.focus();
    } catch {
      input.focus();
    }
  };

  const handleMobileDateClick = () => {
    if (!checkIn || checkOut) {
      openMobileDatePicker(checkInInputRef.current);
      return;
    }
    openMobileDatePicker(checkOutInputRef.current);
  };

  const handleMobileDateKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    handleMobileDateClick();
  };

  const searchHandler = () => {
    if ((checkIn || checkOut) && (!minCheckOut || !checkOut || checkOut < minCheckOut)) {
      void sweetMixinErrorAlert(t("home.hero.invalidStayDates"));
      return;
    }

    const queryInput: PropertiesInquiry = {
      page: 1,
      limit: 12,
      sort: "propertyViews",
      direction: Direction.DESC,
      search: {
        minGuests: guests,
        propertyCityList: location ? [location] : undefined,
        propertyTypeList: type ? [type] : undefined,
        checkIn: checkIn ? new Date(checkIn) : undefined,
        checkOut: checkOut ? new Date(checkOut) : undefined,
      },
    };

    router.push({
      pathname: "/property",
      query: { input: JSON.stringify(queryInput) },
    });
  };

  return (
    <>
      {/* DYNAMIC FULL-BLEED FIXED BACKGROUND STAGE — single viewport-fixed backdrop for the entire home page */}
      <div className="hero-bg-stage" aria-hidden="true">
        {slides.map((slide, slideIdx) => {
          if (!mountedBgIds[slide.id]) return null;
          const isCurrent = slide.id === activeSlide.id;
          const isInitialLeadSlide = slideIdx === 0;
          return (
            <motion.div
              key={slide.id}
              className="hero-bg-slide"
              initial={
                shouldReduceMotion
                  ? false
                  : isInitialLeadSlide
                    ? { opacity: 0.9, scale: 1.09 }
                    : { opacity: 0, scale: 1.045 }
              }
              animate={{
                opacity: isCurrent ? 1 : 0,
                scale: isCurrent || shouldReduceMotion ? 1 : 1.045,
              }}
              transition={{
                duration: shouldReduceMotion
                  ? 0
                  : hasSlideChanged
                    ? HOME_HERO_TIMING.bgSlideDuration
                    : HOME_HERO_TIMING.bgSettleDuration,
                ease: HOME_EASE,
              }}
              style={{
                zIndex: isCurrent ? 1 : 0,
                pointerEvents: "none",
              }}
            >
              <img
                src={cachedImages[slide.image] ?? slide.image}
                alt=""
                className="hero-bg-img"
                decoding="async"
              />
            </motion.div>
          );
        })}
        <div className="hero-bg-top-gradient" />
        <div className="hero-bg-scrim" />
      </div>

      <section
        ref={heroRef}
        className="hero-section hero-figma-slider"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setIsHovered(true);
        }}
        onPointerLeave={() => setIsHovered(false)}
      >
        {/* FOREGROUND CONTENT */}
        <div className="hero-banner">
        <div className="hero-content-container">
          <div className="hero-main-content hero-slider-grid">
            {/* LEFT COLUMN — Editorial Title, Description & Figma Accent CTA */}
            <div className="hero-left hero-slider-copy">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  className="hero-animated-copy"
                  initial={false}
                  animate={{ opacity: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0, transition: { duration: 0.05 } }
                      : {
                          opacity: 0,
                          y: -10,
                          transition: { duration: 0.22, ease: HOME_EASE },
                        }
                  }
                >
                  <motion.div
                    className="hero-slide-meta-pill"
                    initial={
                      shouldReduceMotion
                        ? false
                        : hasSlideChanged
                          ? { opacity: 0, y: 10 }
                          : { opacity: 0, y: 16, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.28
                          : HOME_HERO_TIMING.eyebrowDuration,
                      delay: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0
                          : HOME_HERO_TIMING.eyebrowDelay,
                      ease: HOME_EASE,
                    }}
                  >
                    <span className="pill-dot" />
                    <span>{activeSlide.country}</span>
                    <span className="pill-sep">·</span>
                    <span className="pill-counter">
                      {String(safeIndex + 1).padStart(2, "0")} /{" "}
                      {String(totalSlides).padStart(2, "0")}
                    </span>
                  </motion.div>

                  <motion.h1
                    className="hero-title hero-figma-title"
                    initial={
                      shouldReduceMotion
                        ? false
                        : hasSlideChanged
                          ? {
                              opacity: 0,
                              y: 18,
                              clipPath: "inset(-12% -10% 100% -10%)",
                            }
                          : {
                              opacity: 0.01,
                              y: 34,
                              clipPath: "inset(-12% -10% 100% -10%)",
                            }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      clipPath: shouldReduceMotion
                        ? "none"
                        : "inset(-26% -12% -32% -12%)",
                      transitionEnd: { clipPath: "none" },
                    }}
                    transition={{
                      duration: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.38
                          : HOME_HERO_TIMING.titleDuration,
                      delay: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.04
                          : HOME_HERO_TIMING.titleDelay,
                      ease: HOME_EASE,
                    }}
                  >
                    {activeSlide.title}
                  </motion.h1>

                  <motion.p
                    className="hero-subtitle hero-figma-desc"
                    initial={
                      shouldReduceMotion
                        ? false
                        : hasSlideChanged
                          ? { opacity: 0, y: 12 }
                          : { opacity: 0, y: 22 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.34
                          : HOME_HERO_TIMING.subtitleDuration,
                      delay: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.09
                          : HOME_HERO_TIMING.subtitleDelay,
                      ease: HOME_EASE,
                    }}
                  >
                    {activeSlide.description}
                  </motion.p>

                  <motion.div
                    className="hero-cta-row"
                    initial={
                      shouldReduceMotion
                        ? false
                        : hasSlideChanged
                          ? { opacity: 0, y: 10 }
                          : { opacity: 0, y: 20, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.3
                          : HOME_HERO_TIMING.ctaDuration,
                      delay: shouldReduceMotion
                        ? 0
                        : hasSlideChanged
                          ? 0.13
                          : HOME_HERO_TIMING.ctaDelay,
                      ease: HOME_EASE,
                    }}
                  >
                    <Link href="/destination" className="hero-figma-cta">
                      <span>{t("home.trending.exploreAll")}</span>
                      <ArrowForwardRoundedIcon className="cta-icon" />
                    </Link>
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>

            {device === "desktop" && (
              <div className="hero-right hero-deck-column">
                <motion.div
                  className="hero-deck-controls"
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, x: 24 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: shouldReduceMotion
                      ? 0
                      : HOME_HERO_TIMING.deckControlsDuration,
                    delay: shouldReduceMotion
                      ? 0
                      : HOME_HERO_TIMING.deckControlsDelay,
                    ease: HOME_EASE,
                  }}
                >
                  <button
                    type="button"
                    className="hero-deck-arrow"
                    onClick={handlePrevSlide}
                    aria-label={t("common.pagination.previous")}
                  >
                    <ChevronLeftRoundedIcon />
                  </button>
                  <button
                    type="button"
                    className="hero-deck-arrow"
                    onClick={handleNextSlide}
                    aria-label={t("common.pagination.next")}
                  >
                    <ChevronRightRoundedIcon />
                  </button>
                </motion.div>

                <div className="hero-deck-track" role="list">
                  {visibleDeck.map(({ slide, slideIndex, slot }) => {
                    const isActive = slot === 0;
                    const useIntroCascade = !hasSlideChanged && !introSettled;
                    return (
                      <motion.button
                        key={slide.id}
                        layout={!shouldReduceMotion}
                        type="button"
                        role="listitem"
                        aria-current={isActive ? "true" : undefined}
                        className={`hero-deck-card ${
                          isActive ? "is-active" : ""
                        } slot-${slot}`}
                        onClick={() => handleSelectCard(slideIndex)}
                        initial={
                          shouldReduceMotion
                            ? false
                            : hasSlideChanged
                              ? { opacity: 0, scale: 0.94 }
                              : { opacity: 0, x: 44, scale: 0.92 }
                        }
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        whileHover={
                          shouldReduceMotion
                            ? undefined
                            : {
                                y: isActive ? 8 : -8,
                                scale: 1.02,
                                transition: {
                                  duration: 0.2,
                                  delay: 0,
                                  ease: HOME_EASE,
                                },
                              }
                        }
                        whileTap={
                          shouldReduceMotion
                            ? undefined
                            : {
                                scale: 0.98,
                                transition: {
                                  duration: 0.14,
                                  delay: 0,
                                  ease: HOME_EASE,
                                },
                              }
                        }
                        transition={{
                          layout: { type: "spring", stiffness: 260, damping: 28 },
                          duration: shouldReduceMotion
                            ? 0
                            : useIntroCascade
                              ? HOME_HERO_TIMING.deckCardDuration
                              : 0.26,
                          delay:
                            shouldReduceMotion || !useIntroCascade
                              ? 0
                              : HOME_HERO_TIMING.deckCardBaseDelay +
                                slot * HOME_HERO_TIMING.deckCardStep,
                          ease: HOME_EASE,
                        }}
                      >
                        <div className="deck-card-frame">
                          <img
                            src={cachedImages[slide.image] ?? slide.image}
                            alt={slide.title}
                            className="deck-card-img"
                            loading="eager"
                            decoding="async"
                          />
                          <div className="deck-card-overlay" />
                          <span className="deck-card-country">
                            {slide.country}
                          </span>
                        </div>
                        <span className="deck-card-caption">{slide.title}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* COMPACT GLASS SEARCH FILTER BAR (Preserved & scaled cleanly) */}
          <motion.div
            className="search-filter-container hero-compact-search"
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: 34, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: shouldReduceMotion
                ? 0
                : HOME_HERO_TIMING.searchDuration,
              delay: shouldReduceMotion ? 0 : HOME_HERO_TIMING.searchDelay,
              ease: HOME_EASE,
            }}
          >
            <div className="filter-bar">
              {/* TYPE FIELD */}
              <div className="search-field-wrapper type-wrapper" ref={typeRef}>
                <button
                  type="button"
                  className={`filter-item ${openType ? "active" : ""}`}
                  onClick={() => {
                    setOpenType(!openType);
                    setOpenLocation(false);
                    setOpenGuests(false);
                  }}
                >
                  <ApartmentIcon className="item-icon" />
                  <div className="item-text">
                    <span className="label">{t("home.hero.stayType")}</span>
                    <span className="value">
                      {type
                        ? tEnum("propertyType", type)
                        : t("home.hero.allStays")}
                    </span>
                  </div>
                </button>

                <AnimatePresence>
                  {openType ? (
                    <motion.div
                      className="search-field-dropdown"
                      role="listbox"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: appleEase }}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={!type}
                        onClick={() => {
                          setType("");
                          setOpenType(false);
                        }}
                      >
                        {t("home.hero.allStays")}
                      </button>
                      {STAY_TYPES.map((stayType) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={type === stayType}
                          onClick={() => {
                            setType(stayType);
                            setOpenType(false);
                          }}
                          key={stayType}
                        >
                          <span>{tEnum("propertyType", stayType)}</span>
                        </button>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* LOCATION FIELD */}
              <div
                className="search-field-wrapper location-wrapper"
                ref={locationRef}
              >
                <button
                  type="button"
                  className={`filter-item ${openLocation ? "active" : ""}`}
                  onClick={() => {
                    setOpenLocation(!openLocation);
                    setOpenType(false);
                    setOpenGuests(false);
                  }}
                >
                  <LocationOnIcon className="item-icon" />
                  <div className="item-text">
                    <span className="label">{t("home.hero.location")}</span>
                    <span className="value">
                      {location || t("home.hero.anywhere")}
                    </span>
                  </div>
                </button>

                <AnimatePresence>
                  {openLocation ? (
                    <motion.div
                      className="search-field-dropdown"
                      role="listbox"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: appleEase }}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={!location}
                        onClick={() => {
                          setLocation("");
                          setOpenLocation(false);
                        }}
                      >
                        {t("home.hero.anywhere")}
                      </button>
                      {citiesLoading || citiesError || !locationOptions.length ? (
                        <button type="button" disabled>
                          {t(citiesLoading ? "common.loading" : citiesError ? "home.stays.unavailable" : "common.noResults")}
                        </button>
                      ) : null}
                      {locationOptions.map((loc) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={location === loc}
                          onClick={() => {
                            setLocation(loc);
                            setOpenLocation(false);
                          }}
                          key={loc}
                        >
                          <span>{loc}</span>
                        </button>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* DATES FIELD */}
              <div
                className="filter-item date-item"
                role={device === "mobile" ? "button" : undefined}
                tabIndex={device === "mobile" ? 0 : undefined}
                onClick={device === "mobile" ? handleMobileDateClick : undefined}
                onKeyDown={
                  device === "mobile" ? handleMobileDateKeyDown : undefined
                }
              >
                <CalendarMonthIcon className="item-icon" />
                <div className="item-text">
                  <span className="label">{t("home.hero.dates")}</span>
                  {device === "mobile" ? (
                    <div className="date-inputs">
                      {checkIn || checkOut ? (
                        <span className="value">
                          {checkIn ? checkIn.slice(5) : "—"} –{" "}
                          {checkOut ? checkOut.slice(5) : "—"}
                        </span>
                      ) : (
                        <span className="value placeholder">
                          {t("home.hero.addDates")}
                        </span>
                      )}
                      <input
                        ref={checkInInputRef}
                        type="date"
                        value={checkIn}
                        max="9999-12-30"
                        onChange={(e) => handleCheckInChange(e.target.value)}
                        className="mobile-date-picker-input"
                        tabIndex={-1}
                        aria-hidden="true"
                      />
                      <input
                        ref={checkOutInputRef}
                        type="date"
                        value={checkOut}
                        max="9999-12-31"
                        min={minCheckOut}
                        onChange={(e) => handleCheckOutChange(e.target.value)}
                        className="mobile-date-picker-input"
                        tabIndex={-1}
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <div className="date-inputs">
                      <input
                        type="date"
                        value={checkIn}
                        max="9999-12-30"
                        onClick={(e) => {
                          try {
                            e.currentTarget.showPicker?.();
                          } catch {}
                        }}
                        onChange={(e) => handleCheckInChange(e.target.value)}
                        className="date-input"
                        aria-label={t("home.hero.checkIn")}
                      />
                      <span className="date-separator">—</span>
                      <input
                        type="date"
                        value={checkOut}
                        max="9999-12-31"
                        min={minCheckOut}
                        onClick={(e) => {
                          try {
                            e.currentTarget.showPicker?.();
                          } catch {}
                        }}
                        onChange={(e) => handleCheckOutChange(e.target.value)}
                        className="date-input"
                        aria-label={t("home.hero.checkOut")}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* GUESTS FIELD */}
              <div
                className="search-field-wrapper guests-wrapper"
                ref={guestsRef}
              >
                <button
                  type="button"
                  className={`filter-item ${openGuests ? "active" : ""}`}
                  onClick={() => {
                    setOpenGuests(!openGuests);
                    setOpenType(false);
                    setOpenLocation(false);
                  }}
                >
                  <GroupIcon className="item-icon" />
                  <div className="item-text">
                    <span className="label">{t("home.hero.travelers")}</span>
                    <span className="value">
                      {t("home.hero.guests", { count: guests })}
                    </span>
                  </div>
                </button>

                <AnimatePresence>
                  {openGuests ? (
                    <motion.div
                      className="search-field-dropdown"
                      role="listbox"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: appleEase }}
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={guests === num}
                          onClick={() => {
                            setGuests(num);
                            setOpenGuests(false);
                          }}
                          key={num}
                        >
                          <span>
                            {t(
                              num > 1
                                ? "home.hero.guestOptionPlural"
                                : "home.hero.guestOption",
                              { count: num },
                            )}
                          </span>
                        </button>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* COMPACT SEARCH ACTION BUTTON */}
              <motion.button
                type="button"
                className="search-submit-btn"
                onClick={searchHandler}
                aria-label={t("home.hero.searchStays")}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                transition={{ duration: 0.18, ease: appleEase }}
              >
                <SearchIcon />
                <span className="search-btn-text">
                  {t("home.hero.searchStays")}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
    </>
  );
};

export default Hero;
