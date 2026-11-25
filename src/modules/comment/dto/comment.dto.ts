import { z } from "zod";
import {
  commentById,
  createComment,
  getAllPostCommentsById,
  updateComment,
} from "../comment.validation";

export type CreateCommentDto = z.infer<ReturnType<typeof createComment>>;
export type UpdateCommentDto = z.infer<ReturnType<typeof updateComment>>;
export type GetAllPostCommentsByIdDto = z.infer<
  ReturnType<typeof getAllPostCommentsById>
>;
export type GetCommentByIdDto = z.infer<ReturnType<typeof commentById>>;
export type DeleteCommentByIdDto = z.infer<ReturnType<typeof commentById>>;
