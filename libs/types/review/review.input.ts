import { ReviewGroup } from "../../enums/review.enum";

export interface RatingInput {
  reviewGroup: ReviewGroup;
  reviewRefId: string;
  reviewRating: number;
}
