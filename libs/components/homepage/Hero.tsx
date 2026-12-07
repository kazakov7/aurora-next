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
import { Destination } from "../../types/destination/destination";
import { useI18n } from "../../i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { appleEase } from "../../motion/transitions";
import useDeviceDetect from "../../hooks/useDeviceDetect";
import {
  getCachedHeroImageSync,
  warmHeroImageCache,
} from "../../utils/heroImageCache";

interface HeroProps {
  destinations: Destination[];
}

interface HeroSlide {
  id: string;
  title: string;
  country: string;
  description: string;
  image: string;
  stays?: number;
  tours?: number;
  city?: string;
  destinationId?: string;
}

const STAY_TYPES: PropertyType[] = [
  PropertyType.HOTEL,
  PropertyType.RESORT,
  PropertyType.VILLA,
  PropertyType.APARTMENT,
];

const FIGMA_SLIDES: HeroSlide[] = [
  {
    id: "figma-highlands",
    title: "Scottish Highlands",
    country: "Scotland",
    description:
      "Scenic steam journeys across the iconic Glenfinnan Viaduct, misty emerald glens, and timeless Highland stone estates.",
    image: "/img/hero-slides/slide-2.jpg?v=user5",
    stays: 29,
    tours: 18,
  },
  {
    id: "figma-paris",
    title: "Paris Skyline",
    country: "France",
    description:
      "Illuminated architectural landmarks of La Défense, modern luxury suites, and curated evening city tours across Paris.",
    image: "/img/hero-slides/slide-3.jpg?v=user5",
    stays: 54,
    tours: 27,
  },
  {
    id: "figma-hallstatt",
    title: "Hallstatt",
    country: "Austria",
    description:
      "Lantern-lit alpine chalets reflected in dark emerald waters beneath towering Salzkammergut mountain walls.",
    image: "/img/hero-slides/slide-4.jpg?v=user5",
    stays: 22,
    tours: 16,
  },
  {
    id: "figma-braies",
    title: "Lago di Braies",
    country: "Italy",
    description:
      "Crystal mirror reflections of the Dolomites, historic wooden boathouses, and serene alpine retreats at dawn.",
    image: "/img/hero-slides/slide-5.jpg?v=user5",
    stays: 31,
    tours: 19,
  },
  {
    id: "figma-bukchon",
    title: "Bukchon Hanok",
    country: "South Korea",
    description:
      "Centuries-old tiled courtyards framing N Seoul Tower, boutique hanok stays, and quiet tea houses in central Seoul.",
    image: "/img/hero-slides/slide-6.jpg?v=user9",
    stays: 48,
    tours: 29,
  },
  {
    id: "figma-gyeongbokgung",
    title: "Royal Palaces, Seoul",
    country: "South Korea",
    description:
      "Painted Joseon wooden gates, sunlit pine courtyards, and private cultural heritage tours through historic Seoul.",
    image: "/img/hero-slides/slide-7.jpg?v=user9",
    stays: 44,
    tours: 25,
  },
  {
    id: "figma-sanfrancisco",
    title: "San Francisco",
    country: "United States",
    description:
      "Golden Gate twilight views from the Marin Headlands, bayfront hotels, and scenic Pacific coastal drives.",
    image: "/img/hero-slides/slide-8.jpg?v=user9",
    stays: 52,
    tours: 23,
  },
  {
    id: "figma-glass-lake",
    title: "Glass Lake, Dolomites",
    country: "Italy",
    description:
      "Rowing across emerald glacial waters beneath sunlit alpine cliffs at Pragser Wildsee in South Tyrol.",
    image: "/img/hero-slides/slide-9.jpg?v=user9",
    stays: 27,
    tours: 17,
  },
];

const Hero = (_props: HeroProps) => {
  const router = useRouter();
  const device = useDeviceDetect();
  const shouldReduceMotion = useReducedMotion();
  const { t, tEnum } = useI18n();

  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(2);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const [openType, setOpenType] = useState(false);
  const [openLocation, setOpenLocation] = useState(false);
  const [openGuests, setOpenGuests] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cachedImages, setCachedImages] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      FIGMA_SLIDES.map((s) => [s.image, getCachedHeroImageSync(s.image)]),
    ),
  );
  const [mountedBgIds, setMountedBgIds] = useState<Record<string, boolean>>(() => ({
    [FIGMA_SLIDES[0].id]: true,
  }));

  const typeRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);
  const guestsRef = useRef<HTMLDivElement>(null);
  const checkInInputRef = useRef<HTMLInputElement>(null);
  const checkOutInputRef = useRef<HTMLInputElement>(null);

  const locationOptions = [
    "Seoul",
    "Tokyo",
    "Paris",
    "Osaka",
    "Bangkok",
    "Fukuoka",
  ];

  /** Use exclusively the 5 curated Figma hero slides */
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

  /** Auto-rotate slides smoothly unless hovered/paused or search dropdown open */
  useEffect(() => {
    if (
      shouldReduceMotion ||
      paused ||
      openType ||
      openLocation ||
      openGuests ||
      totalSlides <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, paused, openType, openLocation, openGuests, totalSlides]);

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
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  const handleSelectCard = (slideIndex: number) => {
    setActiveIndex(slideIndex);
  };

  const handleCheckInChange = (value: string) => {
    setCheckIn(value);
    if (checkOut && value > checkOut) {
      setCheckOut("");
    }
  };

  const handleCheckOutChange = (value: string) => {
    setCheckOut(value);
  };

  const openMobileDatePicker = (input: HTMLInputElement | null) => {
    if (!input) return;
    try {
      input.showPicker?.();
    } catch {
      input.focus();
    }
  };

  const handleMobileDateClick = () => {
    if (!checkIn || checkOut) {
      if (checkIn && checkOut) setCheckOut("");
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
    const searchObj: Record<string, unknown> = {};
    if (location) searchObj.propertyCityList = [location];
    if (type) searchObj.propertyTypeList = [type];
    if (guests) searchObj.minGuests = guests;
    if (checkIn) searchObj.checkIn = checkIn;
    if (checkOut) searchObj.checkOut = checkOut;

    const queryInput = {
      page: 1,
      limit: 12,
      sort: "propertyViews",
      direction: "DESC",
      search: searchObj,
    };

    router.push({
      pathname: "/property",
      query: { input: JSON.stringify(queryInput) },
    });
  };

  const ctaHref = activeSlide.destinationId
    ? { pathname: "/destination/detail", query: { id: activeSlide.destinationId } }
    : "/destination";

  return (
    <section
      className="hero-section hero-figma-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* DYNAMIC FULL-BLEED BACKGROUND STAGE — persistent pre-cached layers for 0ms GPU crossfade */}
      <div className="hero-bg-stage" aria-hidden="true">
        {slides.map((slide) => {
          if (!mountedBgIds[slide.id]) return null;
          const isCurrent = slide.id === activeSlide.id;
          return (
            <motion.div
              key={slide.id}
              className="hero-bg-slide"
              initial={false}
              animate={{
                opacity: isCurrent ? 1 : 0,
                scale: isCurrent || shouldReduceMotion ? 1 : 1.05,
              }}
              transition={{ duration: 0.72, ease: appleEase }}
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
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 16 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -12 }
                  }
                  transition={{ duration: 0.36, ease: appleEase }}
                >
                  <div className="hero-slide-meta-pill">
                    <span className="pill-dot" />
                    <span>{activeSlide.country}</span>
                    <span className="pill-sep">·</span>
                    <span className="pill-counter">
                      {String(safeIndex + 1).padStart(2, "0")} /{" "}
                      {String(totalSlides).padStart(2, "0")}
                    </span>
                  </div>

                  <h1 className="hero-title hero-figma-title">
                    {activeSlide.title}
                  </h1>
                  <p className="hero-subtitle hero-figma-desc">
                    {activeSlide.description}
                  </p>

                  <div className="hero-cta-row">
                    <Link href={ctaHref} className="hero-figma-cta">
                      <span>{t("home.trending.exploreAll")}</span>
                      <ArrowForwardRoundedIcon className="cta-icon" />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* RIGHT COLUMN — Figma Vertical Destination Card Deck + Prev/Next */}
            <div className="hero-right hero-deck-column">
              <div className="hero-deck-controls">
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
              </div>

              <div className="hero-deck-track" role="list">
                {visibleDeck.map(({ slide, slideIndex, slot }) => {
                  const isActive = slot === 0;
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
                      whileHover={
                        shouldReduceMotion
                          ? undefined
                          : { y: isActive ? 8 : -8, scale: 1.02 }
                      }
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                      transition={{
                        layout: { type: "spring", stiffness: 260, damping: 28 },
                        duration: 0.25,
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
          </div>

          {/* COMPACT GLASS SEARCH FILTER BAR (Preserved & scaled cleanly) */}
          <div className="search-filter-container hero-compact-search">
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
                          {checkIn ? checkIn.slice(5) : "—"} to{" "}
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
                        onChange={(e) => handleCheckInChange(e.target.value)}
                        className="mobile-date-picker-input"
                        tabIndex={-1}
                        aria-hidden="true"
                      />
                      <input
                        ref={checkOutInputRef}
                        type="date"
                        value={checkOut}
                        min={checkIn || undefined}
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
                        min={checkIn || undefined}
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
                  {t("home.hero.searchExperiences")}
                </span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
