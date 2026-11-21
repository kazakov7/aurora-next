import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper";
import {
  ApolloError,
  useApolloClient,
  useMutation,
  useQuery,
  useReactiveVar,
} from "@apollo/client";
import { SUBSCRIBE, UNSUBSCRIBE } from "../../../apollo/user/mutation";
import { GET_MEMBER, GET_MY_FOLLOWING_IDS } from "../../../apollo/user/query";
import { userVar } from "../../../apollo/store";
import { getJwtToken } from "../../auth";
import { Message } from "../../enums/common.enum";
import { Member } from "../../types/member/member";
import { DEFAULT_USER_AVATAR, getImageUrl } from "../../config";
import { sweetMixinErrorAlert } from "../../sweetAlert";
import { useI18n } from "../../i18n";
import { RevealOnScroll } from "../motion/RevealOnScroll";
import { StaggerContainer } from "../motion/StaggerContainer";
import { StaggerItem } from "../motion/StaggerItem";
import useDeviceDetect from "../../hooks/useDeviceDetect";

interface CommunityCuratorsProps {
  travelers: Member[];
  loading?: boolean;
  error?: ApolloError;
  refetchCurators: () => Promise<void>;
  authChecked: boolean;
}

interface FollowingIdsResponse {
  getMemberFollowings?: {
    list: Array<{ followingId: string }>;
  };
}

const CommunityCurators = ({
  travelers,
  loading,
  error,
  refetchCurators,
  authChecked,
}: CommunityCuratorsProps) => {
  const { t, tEnum, tError } = useI18n();
  const router = useRouter();
  const apolloClient = useApolloClient();
  const user = useReactiveVar(userVar);
  const [followOverrides, setFollowOverrides] = useState<
    Record<string, boolean>
  >({});
  const [updatingFollowIds, setUpdatingFollowIds] = useState<
    Record<string, boolean>
  >({});

  /** APOLLO REQUESTS **/
  const [subscribe] = useMutation(SUBSCRIBE);
  const [unsubscribe] = useMutation(UNSUBSCRIBE);
  const {
    data: followingData,
    loading: followingLoading,
    refetch: refetchFollowing,
  } = useQuery<FollowingIdsResponse>(GET_MY_FOLLOWING_IDS, {
    fetchPolicy: "network-only",
    skip: !user?._id,
    variables: {
      input: {
        page: 1,
        limit: Math.max(user?.memberFollowings ?? 0, 100),
        search: { followerId: user?._id },
      },
    },
  });

  const followingIds = useMemo(
    () =>
      new Set<string>(
        (followingData?.getMemberFollowings?.list ?? []).map(
          (follow) => follow.followingId,
        ),
      ),
    [followingData],
  );

  const curators = travelers;

  /** LIFECYCLES **/
  useEffect(() => {
    setFollowOverrides({});
  }, [user?._id]);

  /** HANDLERS **/
  const followHandler = async (
    event: React.MouseEvent,
    curatorId: string,
    isFollowing: boolean,
  ) => {
    event.stopPropagation();
    if (updatingFollowIds[curatorId]) return;

    try {
      if (!user?._id || !getJwtToken()) {
        await sweetMixinErrorAlert(t(Message.NOT_AUTHENTICATED));
        await router.push({
          pathname: "/account/login",
          query: { referrer: router.asPath },
        });
        return;
      }

      setUpdatingFollowIds((current) => ({ ...current, [curatorId]: true }));
      const mutationOptions = { variables: { input: curatorId } };

      if (isFollowing) {
        await unsubscribe(mutationOptions);
      } else {
        await subscribe(mutationOptions);
      }

      const verification = await apolloClient.query<{ getMember: Member }>({
        query: GET_MEMBER,
        variables: { input: curatorId },
        fetchPolicy: "network-only",
      });
      const persistedFollowing = Boolean(
        verification.data.getMember?.meFollowed?.[0]?.myFollowing,
      );

      if (persistedFollowing === isFollowing) {
        throw new Error(t("common.followUpdateFailed"));
      }

      await Promise.all([refetchCurators(), refetchFollowing()]);
      setFollowOverrides((current) => ({
        ...current,
        [curatorId]: persistedFollowing,
      }));
    } catch (err: unknown) {
      setFollowOverrides((current) => ({
        ...current,
        [curatorId]: isFollowing,
      }));
      const errorMessage = tError(err, "common.followUpdateFailed");
      console.log("ERROR, followHandler:", errorMessage);
      sweetMixinErrorAlert(errorMessage);
    } finally {
      setUpdatingFollowIds((current) => ({ ...current, [curatorId]: false }));
    }
  };

  const device = useDeviceDetect();
  const isMobile = device === "mobile";

  const renderCuratorCard = (curator: Member, index: number) => {
    const hasFollowingSnapshot = Boolean(followingData?.getMemberFollowings);
    const rankingFollowing = Boolean(curator.meFollowed?.[0]?.myFollowing);
    const persistedFollowing =
      user?._id && hasFollowingSnapshot
        ? followingIds.has(curator._id)
        : rankingFollowing;
    const isFollowing = followOverrides[curator._id] ?? persistedFollowing;
    const isInitialFollowSync =
      !authChecked ||
      Boolean(user?._id && followingLoading && !hasFollowingSnapshot);
    const isUpdatingFollow =
      Boolean(updatingFollowIds[curator._id]) || isInitialFollowSync;
    const avatarUrl = getImageUrl(curator.memberImage, DEFAULT_USER_AVATAR);
    const isSelf = curator._id === user?._id;

    const memberRole =
      curator.memberDesc ||
      (curator.memberType ? tEnum("memberType", curator.memberType) : "") ||
      "Travel Explorer";

    const followersCount = curator.memberFollowers ?? 0;
    const followersLabel = `${followersCount.toLocaleString()} ${t(
      "home.community.followers",
    )}`;

    const badgeLabel = curator.memberType === "AGENT" ? "Agent" : "Premium";

    return (
      <article className="modern-curator-card">
        {/* Top Right Status Indicators: Green Online Dot + Blue Star Verified Badge */}
        <div className="card-top-indicators">
          <span className="online-status-dot" aria-label="Online" />
          <span className="verified-star-badge" aria-label="Verified">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </span>
        </div>

        {/* Circular Avatar Ring */}
        <div className="card-avatar-ring">
          <Link
            href={isSelf ? "/mypage" : `/member?memberId=${curator._id}`}
            className="avatar-link"
          >
            <img
              src={avatarUrl}
              alt={curator.memberFullName || curator.memberNick}
              className="curator-avatar-img"
              onError={(event) => {
                event.currentTarget.src = DEFAULT_USER_AVATAR;
              }}
            />
          </Link>
        </div>

        {/* Name */}
        <h3 className="card-member-name">
          <Link
            href={isSelf ? "/mypage" : `/member?memberId=${curator._id}`}
            className="name-link"
          >
            {curator.memberFullName || curator.memberNick}
          </Link>
        </h3>

        {/* Role */}
        <p className="card-member-role" title={memberRole}>
          {memberRole}
        </p>

        {/* Followers */}
        <p className="card-member-followers">{followersLabel}</p>

        {/* Badge Pill */}
        <div className="card-badge-container">
          <span className="card-tier-badge">{badgeLabel}</span>
        </div>

        {/* Action Buttons: Follow (left) & Chat (right) */}
        <div className="card-action-buttons">
          {!isSelf ? (
            <button
              type="button"
              className={`card-pill-btn follow-action-btn ${
                isFollowing ? "active-following" : ""
              }`}
              onClick={(event) =>
                followHandler(event, curator._id, isFollowing)
              }
              disabled={isUpdatingFollow}
              aria-label={
                isFollowing ? t("common.unfollow") : t("common.follow")
              }
              title={
                isFollowing ? t("common.unfollow") : t("common.follow")
              }
            >
              {isUpdatingFollow ? (
                <span className="material-symbols-outlined spin-icon">
                  sync
                </span>
              ) : isFollowing ? (
                <span className="material-symbols-outlined check-icon">
                  how_to_reg
                </span>
              ) : (
                <span className="material-symbols-outlined plus-icon">
                  person_add
                </span>
              )}
            </button>
          ) : (
            <Link
              href="/mypage"
              className="card-pill-btn follow-action-btn"
              title="You"
            >
              <span className="material-symbols-outlined self-icon">
                person
              </span>
            </Link>
          )}

          <Link
            href={isSelf ? "/mypage" : `/chat?recipientId=${curator._id}`}
            className="card-pill-btn message-action-btn"
            aria-label={t("navigation.chat")}
            title={t("navigation.chat")}
          >
            <span className="material-symbols-outlined chat-icon">
              chat_bubble
            </span>
          </Link>
        </div>
      </article>
    );
  };

  return (
    <section className="curators-section">
      <div className="section-container">
        <RevealOnScroll distance={16}>
          <div className="section-header">
            <div>
              <span className="section-tag">{t("home.community.eyebrow")}</span>
              <h2 className="section-title">{t("home.community.title")}</h2>
            </div>
            <Link href="/community" className="section-link">
              <span>{t("home.community.explore")}</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
          </div>
        </RevealOnScroll>

        {loading && !curators.length ? (
          <p className="curators-empty-state">{t("home.community.loading")}</p>
        ) : null}
        {!loading && error ? (
          <p className="curators-empty-state">
            {t("home.community.unavailable")}
          </p>
        ) : null}

        {isMobile ? (
          <div className="curators-mobile-swiper">
            <Swiper
              modules={[A11y, Keyboard]}
              keyboard={{ enabled: true }}
              spaceBetween={16}
              slidesPerView="auto"
              slidesOffsetBefore={16}
              slidesOffsetAfter={16}
            >
              {curators.map((curator: Member, index: number) => (
                <SwiperSlide key={curator._id}>
                  {renderCuratorCard(curator, index)}
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        ) : (
          <StaggerContainer className="curators-grid">
            {curators.map((curator: Member, index: number) => (
              <StaggerItem key={curator._id}>
                {renderCuratorCard(curator, index)}
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}

        {!loading && !error && curators.length === 0 ? (
          <p className="curators-empty-state">{t("home.community.empty")}</p>
        ) : null}
      </div>
    </section>
  );
};

export default CommunityCurators;
