import { ReviewGroup, ReviewStatus } from "../../enums/review.enum";
import { Member } from "../member/member";

export interface Review {
  _id: string;
  memberId: string;
  bookingId?: string;
  reviewGroup: ReviewGroup;
  reviewRefId: string;
  reviewRating: number;
  reviewStatus: ReviewStatus;
  memberData?: Member;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
