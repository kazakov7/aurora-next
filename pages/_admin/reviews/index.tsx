import React, { useState } from "react";
import { NextPage } from "next";
import { useMutation, useQuery } from "@apollo/client";
import withAdminLayout from "../../../libs/components/layout/LayoutAdmin";
import { GET_ALL_COMMENTS_BY_ADMIN } from "../../../apollo/admin/query";
import { REMOVE_COMMENT_BY_ADMIN } from "../../../apollo/admin/mutation";
import { Comment } from "../../../libs/types/comment/comment";
import { AllCommentsInquiry } from "../../../libs/types/comment/comment.input";
import { Member } from "../../../libs/types/member/member";
import { CommentGroup } from "../../../libs/enums/comment.enum";
import { Direction } from "../../../libs/enums/common.enum";
import { DEFAULT_USER_AVATAR, getImageUrl } from "../../../libs/config";
import {
  sweetConfirmAlert,
  sweetMixinErrorAlert,
  sweetTopSmallSuccessAlert,
} from "../../../libs/sweetAlert";
import { useI18n } from "../../../libs/i18n";

const PAGE_LIMIT = 10;
const TARGET_ROUTES: Record<CommentGroup, string> = {
  [CommentGroup.PROPERTY]: "/property/detail",
  [CommentGroup.TOUR]: "/tour/detail",
  [CommentGroup.DESTINATION]: "/destination/detail",
  [CommentGroup.ARTICLE]: "/community/detail",
};
const INITIAL_COMMENT_FILTER: AllCommentsInquiry = {
  page: 1,
  limit: PAGE_LIMIT,
  sort: "createdAt",
  direction: Direction.DESC,
  search: {},
};

const AdminReviewsPage: NextPage = () => {
  const { t, tEnum, tError, formatDate } = useI18n();
  const [commentFilter, setCommentFilter] = useState<AllCommentsInquiry>(
    INITIAL_COMMENT_FILTER
  );

  /** APOLLO REQUESTS **/
  const {
    data,
    loading,
    refetch: refetchComments,
  } = useQuery(GET_ALL_COMMENTS_BY_ADMIN, {
    fetchPolicy: "network-only",
    variables: { input: commentFilter },
    notifyOnNetworkStatusChange: true,
  });
  const [removeCommentByAdmin] = useMutation(REMOVE_COMMENT_BY_ADMIN);

  const comments: Comment[] = data?.getAllCommentsByAdmin?.list || [];
  const total = data?.getAllCommentsByAdmin?.metaCounter?.[0]?.total || 0;
  const page = commentFilter.page;
  const searchText = commentFilter.search.text ?? "";

  /** HANDLERS **/
  const setPage = (next: number) => {
    setCommentFilter((prev) => ({ ...prev, page: next }));
  };

  const handleSearchChange = (text: string) => {
    const value = text.trim() === "" ? undefined : text;
    setCommentFilter((prev) => ({
      ...prev,
      search: { ...prev.search, text: value },
      page: 1,
    }));
  };

  const handleGroupChange = (value: string) => {
    setCommentFilter((prev) => ({
      ...prev,
      search: {
        ...prev.search,
        commentGroup: value === "all" ? undefined : (value as CommentGroup),
      },
      page: 1,
    }));
  };

  const handleRemoveComment = async (comment: Comment) => {
    if (!(await sweetConfirmAlert(t("admin.reviews.deleteCommentConfirm"))))
      return;
    try {
      await removeCommentByAdmin({ variables: { commentId: comment._id } });
      sweetTopSmallSuccessAlert(t("admin.reviews.commentDeleted"), 800);
      if (comments.length === 1 && page > 1) setPage(page - 1);
      else await refetchComments();
    } catch (err: any) {
      sweetMixinErrorAlert(tError(err));
    }
  };

  const totalPages = Math.ceil(total / PAGE_LIMIT) || 1;
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endItem = Math.min(page * PAGE_LIMIT, total);

  const renderAuthor = (member?: Member) => (
    <div className="user-avatar-cell">
      <img
        src={getImageUrl(member?.memberImage, DEFAULT_USER_AVATAR)}
        alt={member?.memberNick ?? ""}
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          objectFit: "cover",
          flexShrink: 0,
        }}
      />
      <div className="user-cell">
        <span className="user-name">
          {member?.memberFullName || member?.memberNick || t("common.unknown")}
        </span>
        {member?.memberNick && (
          <span className="user-email">@{member.memberNick}</span>
        )}
      </div>
    </div>
  );

  const renderContent = (content: string) => (
    <span
      title={content}
      style={{
        display: "-webkit-box",
        WebkitLineClamp: 3,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
        maxWidth: 420,
        whiteSpace: "pre-line",
        overflowWrap: "anywhere",
        color: "#141b2b",
      }}
    >
      {content}
    </span>
  );

  const renderTarget = (group: CommentGroup, refId: string) => (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span className="badge-pill indigo">{tEnum("commentGroup", group)}</span>
      <a
        href={`${TARGET_ROUTES[group]}?id=${refId}`}
        target="_blank"
        rel="noopener noreferrer"
        title={t("admin.reviews.openTarget")}
        aria-label={t("admin.reviews.openTarget")}
        style={{ display: "inline-flex", color: "#006194" }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
          open_in_new
        </span>
      </a>
    </div>
  );

  return (
    <div className="admin-overview dashboard-container">
      <div className="overview-header">
        <div className="header-text">
          <h1>{t("admin.reviews.commentsReviewsManagement")}</h1>
          <p>{t("admin.reviews.intro")}</p>
        </div>
      </div>

      <section className="admin-table-section">
        <div className="table-header">
          <div className="header-left">
            <h2>{t("common.comments")}</h2>
          </div>
          <div className="header-right">
            <div className="search-box">
              <span className="material-symbols-outlined">search</span>
              <input
                type="text"
                maxLength={100}
                placeholder={t("admin.reviews.searchComments")}
                value={searchText}
                onChange={(event) => handleSearchChange(event.target.value)}
              />
            </div>
            <div className="filter-select-group">
              <select
                className="filter-select"
                value={commentFilter.search.commentGroup ?? "all"}
                onChange={(event) => handleGroupChange(event.target.value)}
              >
                <option value="all">{t("admin.reviews.allContexts")}</option>
                {Object.values(CommentGroup).map((group) => (
                  <option key={group} value={group}>
                    {tEnum("commentGroup", group)}
                  </option>
                ))}
              </select>
              <button
                className="reset-filter-btn"
                type="button"
                onClick={() => setCommentFilter(INITIAL_COMMENT_FILTER)}
              >
                <span className="material-symbols-outlined">
                  filter_alt_off
                </span>
                {t("common.reset")}
              </button>
            </div>
          </div>
        </div>

        <div className="table-container">
          <table className="admin-table moderation-table">
            <thead>
              <tr>
                <th>{t("admin.reviews.author")}</th>
                <th>{t("common.content")}</th>
                <th>{t("admin.reviews.contextTarget")}</th>
                <th>{t("common.date")}</th>
                <th style={{ width: 120, textAlign: "right" }}>
                  {t("common.actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", padding: "40px" }}
                  >
                    {t("common.loading")}
                  </td>
                </tr>
              ) : total === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", padding: "40px" }}
                  >
                    {t("admin.reviews.noCommentsFound")}
                  </td>
                </tr>
              ) : (
                comments.map((comment) => (
                  <tr key={comment._id}>
                    <td>{renderAuthor(comment.memberData)}</td>
                    <td>{renderContent(comment.commentContent)}</td>
                    <td>
                      {renderTarget(comment.commentGroup, comment.commentRefId)}
                    </td>
                    <td>
                      <span style={{ fontSize: 13, color: "#707881" }}>
                        {formatDate(comment.createdAt)}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => void handleRemoveComment(comment)}
                        title={t("admin.reviews.delete")}
                        aria-label={t("admin.reviews.delete")}
                        style={{
                          padding: "6px",
                          borderRadius: "6px",
                          border: "none",
                          background: "#ffdad6",
                          color: "#ba1a1a",
                          cursor: "pointer",
                        }}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 18 }}
                        >
                          delete
                        </span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            {t("admin.showingRecords", { startItem, endItem, total })}
          </span>
          <div className="pagination">
            <button
              className="page-btn square"
              disabled={page === 1}
              type="button"
              onClick={() => setPage(page - 1)}
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (nextPage) => (
                <button
                  key={nextPage}
                  className={`page-btn ${nextPage === page ? "active" : ""}`}
                  type="button"
                  onClick={() => setPage(nextPage)}
                >
                  {nextPage}
                </button>
              )
            )}
            <button
              className="page-btn square"
              disabled={page >= totalPages}
              type="button"
              onClick={() => setPage(page + 1)}
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default withAdminLayout(AdminReviewsPage);
