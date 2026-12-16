import React from "react";
import Link from "next/link";
import { ApolloError } from "@apollo/client";
import { RankingAgent } from "../../types/ranking/ranking";
import { DEFAULT_USER_AVATAR, getImageUrl } from "../../config";
import { useI18n } from "../../i18n";
import { motion, useReducedMotion } from "framer-motion";
import { RevealOnScroll } from "../motion/RevealOnScroll";
import { StaggerContainer } from "../motion/StaggerContainer";
import { StaggerItem } from "../motion/StaggerItem";
import { HoverLift } from "../motion/HoverLift";
import { HOME_EASE, useHomeInView } from "../../motion/homeChoreography";
import useDeviceDetect from "../../hooks/useDeviceDetect";

interface TravelPartnersProps {
  hotelAgents: RankingAgent[];
  tourAgents: RankingAgent[];
  loading?: boolean;
  error?: ApolloError;
}

const PartnerCard = ({ agent }: { agent: RankingAgent }) => {
  const { t } = useI18n();
  const member = agent.memberData;
  const name =
    agent.companyName || member?.memberFullName || member?.memberNick;
  return (
    <HoverLift y={-3} scale={1.015} style={{ flexShrink: 0 }}>
      <Link
        href={`/member?memberId=${agent.memberId}`}
        className="marquee-partner-card"
      >
        <div className="card-top">
          <img
            className="partner-avatar"
            src={getImageUrl(member?.memberImage, DEFAULT_USER_AVATAR)}
            alt={name}
          />
          <div className="partner-identity">
            <div className="name-wrapper">
              <p className="partner-name">{name}</p>
              <span className="material-symbols-outlined verified-icon">
                verified
              </span>
            </div>
            <span className="partner-handle">
              {agent.agentType === "HOTEL"
                ? t("home.partners.hotelPartner")
                : t("home.partners.tourPartner")}
            </span>
          </div>
        </div>
        {agent.companyDesc ? (
          <p className="partner-message">{agent.companyDesc}</p>
        ) : null}
        <div className="partner-badge">{t("home.partners.approved")}</div>
      </Link>
    </HoverLift>
  );
};

const PartnerRow = ({
  agents,
  reverse,
  inView,
  delay = 0,
  shouldReduceMotion,
}: {
  agents: RankingAgent[];
  reverse?: boolean;
  inView: boolean;
  delay?: number;
  shouldReduceMotion: boolean;
}) => {
  if (!agents.length) return null;
  const repeatedAgents =
    agents.length < 6
      ? [...agents, ...agents, ...agents, ...agents]
      : [...agents, ...agents];
  const initialX = reverse ? -44 : 44;
  return (
    <motion.div
      className="marquee-row-wrapper"
      initial={
        shouldReduceMotion ? false : { opacity: 0, x: initialX, y: 18 }
      }
      animate={
        inView
          ? { opacity: 1, x: 0, y: 0 }
          : { opacity: 0, x: initialX, y: 18 }
      }
      transition={{
        duration: shouldReduceMotion ? 0 : 0.68,
        delay: shouldReduceMotion ? 0 : delay,
        ease: HOME_EASE,
      }}
    >
      <div className={`marquee-scroll-container ${reverse ? "reverse" : ""}`}>
        {repeatedAgents.map((agent, index) => (
          <PartnerCard key={`${agent._id}-${index}`} agent={agent} />
        ))}
      </div>
    </motion.div>
  );
};

const TravelPartners = ({
  hotelAgents,
  tourAgents,
  loading,
  error,
}: TravelPartnersProps) => {
  const { t } = useI18n();
  const device = useDeviceDetect();
  const isMobile = device === "mobile";
  const shouldReduceMotion = Boolean(useReducedMotion());
  const { ref: marqueeAreaRef, inView: marqueeInView } =
    useHomeInView<HTMLDivElement>({
      disabled: shouldReduceMotion,
    });
  const topPartners = [...hotelAgents.slice(0, 2), ...tourAgents.slice(0, 2)];

  if (!loading && !error && isMobile && topPartners.length === 0) {
    return null;
  }

  return (
    <section className="travel-partners-section">
      <div className="section-container">
        {loading ? (
          <p className="partners-empty-state">{t("home.partners.loading")}</p>
        ) : null}
        {!loading && error ? (
          <p className="partners-empty-state">
            {t("home.partners.unavailable")}
          </p>
        ) : null}

        {!loading && !error && isMobile && topPartners.length > 0 ? (
          <div>
            <RevealOnScroll distance={18} duration={0.56}>
              <div className="partners-header">
                <span className="section-tag">
                  {t("home.partners.eyebrow")}
                </span>
                <h2 className="section-title">{t("home.partners.title")}</h2>
                <p className="section-subtitle">
                  {t("home.partners.description")}
                </p>
              </div>
            </RevealOnScroll>

            <StaggerContainer
              className="partners-mobile-list"
              staggerInterval={0.075}
              delayChildren={0.05}
            >
              {topPartners.map((agent) => {
                const member = agent.memberData;
                const name =
                  agent.companyName ||
                  member?.memberFullName ||
                  member?.memberNick;
                return (
                  <StaggerItem
                    key={agent._id}
                    distance={22}
                    scale={0.97}
                    duration={0.54}
                  >
                    <Link
                      href={`/member?memberId=${agent.memberId}`}
                      className="partner-mobile-card"
                    >
                      <div className="partner-mobile-left">
                        <img
                          className="partner-avatar"
                          src={getImageUrl(
                            member?.memberImage,
                            DEFAULT_USER_AVATAR,
                          )}
                          alt={name}
                        />
                        <div className="partner-identity">
                          <div className="name-wrapper">
                            <span className="partner-name">{name}</span>
                            <span
                              className="material-symbols-outlined verified-check"
                              aria-hidden="true"
                            >
                              verified
                            </span>
                          </div>
                          <span className="partner-handle">
                            {agent.agentType === "HOTEL"
                              ? t("home.partners.hotelPartner")
                              : t("home.partners.tourPartner")}
                          </span>
                        </div>
                      </div>
                      <span className="approved-pill">
                        {t("home.partners.approved")}
                      </span>
                    </Link>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        ) : null}

        {!loading && !error && !isMobile ? (
          <div>
            <RevealOnScroll distance={22} duration={0.62}>
              <div className="partners-header">
                <span className="section-tag">
                  {t("home.partners.eyebrow")}
                </span>
                <h2 className="section-title">{t("home.partners.title")}</h2>
                <p className="section-subtitle">
                  {t("home.partners.description")}
                </p>
              </div>
            </RevealOnScroll>

            <div ref={marqueeAreaRef} className="partners-marquee-area">
              <div className="marquee-fade-left" />
              <PartnerRow
                agents={hotelAgents}
                inView={marqueeInView}
                delay={0.06}
                shouldReduceMotion={shouldReduceMotion}
              />
              <PartnerRow
                agents={tourAgents}
                reverse
                inView={marqueeInView}
                delay={0.18}
                shouldReduceMotion={shouldReduceMotion}
              />
              {hotelAgents.length + tourAgents.length === 0 ? (
                <p className="partners-empty-state">
                  {t("home.partners.empty")}
                </p>
              ) : null}
              <div className="marquee-fade-right" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};

export default TravelPartners;
