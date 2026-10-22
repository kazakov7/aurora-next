import React, { useState } from "react";
import { useMutation, useQuery, useReactiveVar } from "@apollo/client";
import { userVar } from "../../../../apollo/store";
import {
  CREATE_COMMENT,
  SUBMIT_RATING,
} from "../../../../apollo/user/mutation";
import { GET_MY_RATING } from "../../../../apollo/user/query";
import {
  sweetErrorAlert,
  sweetTopSmallSuccessAlert,
} from "../../../sweetAlert";
import { Message } from "../../../enums/common.enum";
import { CommentGroup } from "../../../enums/comment.enum";
import { ReviewGroup } from "../../../enums/review.enum";
import { Comment } from "../../../types/comment/comment";
import {
  COMMENT_MAX_LENGTH,
  DEFAULT_USER_AVATAR,
  getImageUrl,
} from "../../../config";
import { useI18n } from "../../../i18n";

interface DestinationReviewsProps {
  destinationId: string;
  destinationName: string;
  comments: Comment[];
  totalComments: number;
  totalRatings: number;
  averageRating: number;
  onCommentAdded: () => void;
  onRatingAdded: () => void;
}

const defaultUserAvatar = DEFAULT_USER_AVATAR;

const ratingLabelKeys: Record<number, string> = {
  1: "destinations.reviews.rating.1",
  2: "destinations.reviews.rating.2",
  3: "destinations.reviews.rating.3",
  4: "destinations.reviews.rating.4",
  5: "destinations.reviews.rating.5",
};

const DestinationReviews = ({
  destinationId,
  destinationName,
  comments,
  totalComments,
  totalRatings,
  averageRating,
  onCommentAdded,
  onRatingAdded,
}: DestinationReviewsProps) => {
  const { t, tError, formatRelativeTime } = useI18n();
  const user = useReactiveVar(userVar);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [commentText, setCommentText] = useState<string>("");
  const [commentSubmitting, setCommentSubmitting] = useState<boolean>(false);
  const [ratingSubmitting, setRatingSubmitting] = useState<boolean>(false);
  const [likedThumbs, setLikedThumbs] = useState<Record<string, boolean>>({});

  /** APOLLO REQUESTS **/
  const [createComment] = useMutation(CREATE_COMMENT);
  const [submitRating] = useMutation(SUBMIT_RATING);
  const { data: myRatingData, refetch: refetchMyRating } = useQuery(
    GET_MY_RATING,
    {
      fetchPolicy: "network-only",
      variables: {
        reviewGroup: ReviewGroup.DESTINATION,
        reviewRefId: destinationId,
      },
      skip: !user?._id || !destinationId,
    }
  );
  const myRating: number | undefined = myRatingData?.getMyRating?.reviewRating;

  /** HANDLERS **/
  const handleSubmitRating = async () => {
    try {
      if (!user?._id) throw new Error(t(Message.NOT_AUTHENTICATED));
      setRatingSubmitting(true);
      await submitRating({
        variables: {
          input: {
            reviewGroup: ReviewGroup.DESTINATION,
            reviewRefId: destinationId,
            reviewRating: selectedRating,
          },
        },
      });
      await refetchMyRating();
      onRatingAdded();
      await sweetTopSmallSuccessAlert(
        t("destinations.reviews.ratingSaved"),
        900
      );
    } catch (err: any) {
      console.log("ERROR, submitDestinationRating:", err.message);
      await sweetErrorAlert(tError(err, "destinations.reviews.ratingFailed"));
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      if (!user?._id) throw new Error(t(Message.NOT_AUTHENTICATED));
      setCommentSubmitting(true);
      await createComment({
        variables: {
          input: {
            commentGroup: CommentGroup.DESTINATION,
            commentRefId: destinationId,
            commentContent: commentText.trim(),
          },
        },
      });
      setCommentText("");
      onCommentAdded();
    } catch (err: any) {
      console.log("ERROR, createDestinationComment:", err.message);
      await sweetErrorAlert(tError(err, "destinations.reviews.commentFailed"));
    } finally {
      setCommentSubmitting(false);
    }
  };

  const toggleThumb = (commentId: string) => {
    setLikedThumbs((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const userAvatar = getImageUrl(user?.memberImage, defaultUserAvatar);
  const avgScore = averageRating.toFixed(1);

  return (
    <section className="destination-reviews-section" id="traveler-comments">
      <div className="reviews-header-bar">
        <div>
          <div className="title-with-pill">
            <h2 className="reviews-main-title">
              {t("destinations.reviews.title")}
            </h2>
            <span className="community-badge-pill">
              {t("navigation.community")}
            </span>
          </div>
          <p className="reviews-sub-title">
            {t("destinations.reviews.subtitle")}
          </p>
        </div>

        <div className="aggregate-score-badge">
          <div className="score-number-box">{avgScore}</div>
          <div className="score-details-box">
            <div className="stars-group">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className="material-symbols-outlined icon-star"
                  style={{
                    fontVariationSettings:
                      star <= Math.round(averageRating)
                        ? "'FILL' 1"
                        : "'FILL' 0",
                  }}
                >
                  star
                </span>
              ))}
            </div>
            <span className="reviews-tally-label">
              {totalRatings > 0
                ? t("destinations.reviews.verifiedRatings", {
                    totalReviews: totalRatings,
                  })
                : t("destinations.reviews.curatedRatings")}
            </span>
          </div>
        </div>
      </div>

      <div className="review-composer-card">
        <div className="composer-form">
          <div className="composer-top-row">
            <div className="rating-select-area">
              <span className="rate-prompt-text">
                {t("destinations.reviews.rateThisDestination")}
              </span>
              <div className="interactive-stars-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="star-click-btn"
                    onClick={() => setSelectedRating(star)}
                    disabled={myRating !== undefined || ratingSubmitting}
                    aria-label={t("destinations.reviews.star", { star })}
                  >
                    <span
                      className="material-symbols-outlined star-icon"
                      style={{
                        fontVariationSettings:
                          star <= (myRating ?? selectedRating)
                            ? "'FILL' 1"
                            : "'FILL' 0",
                        color:
                          star <= (myRating ?? selectedRating)
                            ? "#f59e0b"
                            : "#bfc7d2",
                      }}
                    >
                      star
                    </span>
                  </button>
                ))}
              </div>
              <span className="selected-rating-text">
                {myRating !== undefined
                  ? t("destinations.reviews.yourRating", { rating: myRating })
                  : t(ratingLabelKeys[selectedRating])}
              </span>
              {myRating === undefined && (
                <button
                  type="button"
                  className="composer-rating-submit-btn"
                  onClick={handleSubmitRating}
                  disabled={ratingSubmitting}
                >
                  {t("destinations.reviews.submitRating")}
                </button>
              )}
            </div>

            <span className="user-login-indicator">
              {user?.memberNick
                ? t("destinations.reviews.loggedInAs", {
                    memberNick: user.memberNick,
                  })
                : t("destinations.reviews.signInToPostNote")}
            </span>
          </div>

          <form onSubmit={handleSubmitComment} className="composer-input-row">
            <img
              src={userAvatar}
              alt={t("destinations.reviews.user")}
              className="composer-user-avatar"
            />
            <div className="input-field-wrapper">
              <input
                type="text"
                className="composer-text-input"
                placeholder={t("destinations.reviews.placeholder", {
                  destinationName,
                })}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={COMMENT_MAX_LENGTH}
                disabled={commentSubmitting}
                required
              />
              <button
                type="submit"
                className="composer-submit-icon-btn"
                disabled={commentSubmitting}
                aria-label={t("destinations.reviews.submitNote")}
              >
                <span className="material-symbols-outlined">arrow_upward</span>
              </button>
            </div>

            <button
              type="submit"
              className="composer-post-btn"
              disabled={commentSubmitting}
            >
              {commentSubmitting
                ? t("common.posting")
                : t("destinations.reviews.postNote")}
            </button>
          </form>
        </div>
      </div>

      <div className="reviews-list-container">
        {totalComments === 0 ? (
          <div className="empty-reviews-box">
            <span className="material-symbols-outlined icon-empty">chat</span>
            <h3 className="empty-title">
              {t("destinations.reviews.noTravelerNotesYet")}
            </h3>
            <p className="empty-desc">
              {t("destinations.reviews.beTheFirst", { destinationName })}
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const authorName =
              comment.memberData?.memberFullName ||
              comment.memberData?.memberNick ||
              t("common.travelerLabel");
            const authorNick = comment.memberData?.memberNick
              ? `@${comment.memberData.memberNick}`
              : "@verified";
            const authorImg = getImageUrl(
              comment.memberData?.memberImage,
              defaultUserAvatar
            );
            const isLiked = !!likedThumbs[comment._id];

            return (
              <article key={comment._id} className="review-card-item">
                <div className="review-header-flex">
                  <div className="author-info-flex">
                    <img
                      src={authorImg}
                      alt={authorName}
                      className="author-avatar"
                    />
                    <div className="author-meta-row">
                      <span className="author-name">{authorName}</span>
                      <span className="author-handle">{authorNick}</span>
                      <span className="meta-dot"></span>
                      <span className="review-date">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`thumb-like-btn ${isLiked ? "liked" : ""}`}
                    onClick={() => toggleThumb(comment._id)}
                    aria-label={t("destinations.reviews.helpfulReview")}
                  >
                    <span
                      className="material-symbols-outlined icon-thumb"
                      style={{
                        fontVariationSettings: isLiked
                          ? "'FILL' 1"
                          : "'FILL' 0",
                      }}
                    >
                      thumb_up
                    </span>
                    <span className="thumb-count">{isLiked ? 1 : 0}</span>
                  </button>
                </div>

                <p className="review-body-text">{comment.commentContent}</p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};

export default DestinationReviews;
