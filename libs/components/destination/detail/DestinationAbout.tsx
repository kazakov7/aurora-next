import React, { useState } from "react";
import { Destination } from "../../../types/destination/destination";
import { sweetTopSmallSuccessAlert } from "../../../sweetAlert";
import { useI18n } from "../../../i18n";

interface DestinationAboutProps {
  destination: Destination;
  onLike: (destinationId: string) => void;
  isLiked: boolean;
  likesCount: number;
  commentsCount: number;
}

const countryFlags: Record<string, string> = {
  Japan: "🇯🇵",
  "South Korea": "🇰🇷",
  Switzerland: "🇨🇭",
  Germany: "🇩🇪",
  Italy: "🇮🇹",
  France: "🇫🇷",
  Spain: "🇪🇸",
  Norway: "🇳🇴",
  Thailand: "🇹🇭",
  Vietnam: "🇻🇳",
  Netherlands: "🇳🇱",
  USA: "🇺🇸",
  "United States": "🇺🇸",
  "United Kingdom": "🇬🇧",
};

const DestinationAbout = ({
  destination,
  onLike,
  isLiked,
  likesCount,
  commentsCount,
}: DestinationAboutProps) => {
  const { t, formatNumber } = useI18n();
  const [shareCopied, setShareCopied] = useState(false);

  const ratingValue =
    typeof destination.destinationRating === "number"
      ? destination.destinationRating.toFixed(1)
      : "—";
  const reviewsTotal = destination.destinationReviews ?? 0;
  const hasCoordinates =
    typeof destination.latitude === "number" &&
    typeof destination.longitude === "number";

  const flagEmoji = countryFlags[destination.destinationCountry] || "🌐";

  /** HANDLERS **/
  const handleShare = async () => {
    if (typeof window === "undefined" || !navigator.clipboard) return;

    await navigator.clipboard.writeText(window.location.href);
    setShareCopied(true);
    await sweetTopSmallSuccessAlert(t("common.linkCopied"), 900);
    setTimeout(() => setShareCopied(false), 2000);
  };

  return (
    <section className="destination-about-section">
      <div className="about-grid-layout">
        {/* Left Column: Editorial Story & Quick Actions */}
        <div className="editorial-col">
          <div className="editorial-meta-tag">
            <span className="flag-bubble">{flagEmoji}</span>
            <span className="editorial-eyebrow">
              {t("destinations.about.destinationOverview")}
            </span>
          </div>

          <h2 className="editorial-heading">
            {t("destinations.about.discover", {
              destinationName: destination.destinationName,
            })}
          </h2>

          {destination.destinationDesc ? (
            <p className="editorial-paragraph">{destination.destinationDesc}</p>
          ) : (
            <p className="editorial-paragraph is-empty">
              {t("destinations.about.noDescription")}
            </p>
          )}

          {/* Key Metric Badges Row */}
          <div
            className="about-stats-row"
            aria-label={t("destinations.about.destinationEngagement")}
          >
            <div className="about-stat views-badge">
              <span className="material-symbols-outlined">visibility</span>
              <strong>{formatNumber(destination.destinationViews ?? 0)}</strong>
              <span>{t("destinations.about.views")}</span>
            </div>

            <button
              type="button"
              className={`about-stat like-badge ${isLiked ? "liked" : ""}`}
              onClick={() => onLike(destination._id)}
              aria-label={t("destinations.about.likeDestination")}
            >
              <span
                className="material-symbols-outlined heart-icon"
                style={{
                  fontVariationSettings: isLiked ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                favorite
              </span>
              <strong>{formatNumber(likesCount)}</strong>
              <span>{t("destinations.about.likes")}</span>
            </button>

            <a
              href="#traveler-comments"
              className="about-stat comments-badge"
              title={t("destinations.about.jumpToTravelerComments")}
            >
              <span className="material-symbols-outlined">chat_bubble</span>
              <strong>{formatNumber(commentsCount)}</strong>
              <span>{t("destinations.about.comments")}</span>
            </a>

            <div className="about-stat rating-badge">
              <span className="material-symbols-outlined star-icon">star</span>
              <strong>{ratingValue}</strong>
              <span>
                {t("destinations.about.reviews", {
                  reviewsTotal: formatNumber(reviewsTotal),
                })}
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="about-actions-row">
            <button
              type="button"
              className="about-action secondary"
              onClick={handleShare}
            >
              <span className="material-symbols-outlined">
                {shareCopied ? "check" : "share"}
              </span>
              <span>
                {shareCopied
                  ? t("destinations.about.copiedLink")
                  : t("common.share")}
              </span>
            </button>

            <a href="#cities" className="about-action primary">
              <span>{t("destinations.about.exploreCities")}</span>
              <span className="material-symbols-outlined">arrow_downward</span>
            </a>
          </div>
        </div>

        {/* Right Column: Destination Passport / Key Intel Card */}
        <div className="quick-info-col">
          <div className="destination-passport-card">
            <div className="passport-card-header">
              <div className="passport-badge">
                <span className="material-symbols-outlined">travel_explore</span>
                <span>DESTINATION PASSPORT</span>
              </div>
              <span className="passport-flag">{flagEmoji}</span>
            </div>

            <div className="passport-card-body">
              <div className="intel-row">
                <div className="intel-icon-box primary">
                  <span className="material-symbols-outlined">location_city</span>
                </div>
                <div className="intel-text">
                  <span className="intel-label">{t("common.destination")}</span>
                  <h4 className="intel-val">{destination.destinationName}</h4>
                  <p className="intel-sub">{destination.destinationCountry}</p>
                </div>
              </div>

              <div className="intel-row">
                <div className="intel-icon-box secondary">
                  <span className="material-symbols-outlined">hotel</span>
                </div>
                <div className="intel-text">
                  <span className="intel-label">
                    {t("destinations.about.availableStays")}
                  </span>
                  <h4 className="intel-val">
                    {t("destinations.about.properties", {
                      destinationProperties: formatNumber(
                        destination.destinationProperties ?? 0
                      ),
                    })}
                  </h4>
                  <p className="intel-sub">{t("destinations.about.staysNote")}</p>
                </div>
              </div>

              <div className="intel-row">
                <div className="intel-icon-box tertiary">
                  <span className="material-symbols-outlined">explore</span>
                </div>
                <div className="intel-text">
                  <span className="intel-label">
                    {t("destinations.about.availableTours")}
                  </span>
                  <h4 className="intel-val">
                    {t("destinations.about.tours", {
                      destinationTours: formatNumber(
                        destination.destinationTours ?? 0
                      ),
                    })}
                  </h4>
                  <p className="intel-sub">
                    {hasCoordinates ? (
                      <a
                        href={`https://maps.google.com/?q=${destination.latitude},${destination.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="coordinates-link"
                      >
                        <span className="material-symbols-outlined map-pin">pin_drop</span>
                        {destination.latitude?.toFixed(4)}, {destination.longitude?.toFixed(4)}
                      </a>
                    ) : (
                      t("destinations.about.noCoordinates")
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="passport-card-footer">
              <div className="verified-seal">
                <span className="material-symbols-outlined shield-icon">verified_user</span>
                <span>Aurora Verified Destination</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DestinationAbout;
