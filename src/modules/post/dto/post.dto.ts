import { z } from "zod";
import { createPost, getUserFeed, postById, updatePost } from "../post.validation";

export type CreatePostDto = z.infer<ReturnType<typeof createPost>>;
export type UpdatePostDto = z.infer<ReturnType<typeof updatePost>>;
export type GetUserFeedDto = z.infer<ReturnType<typeof getUserFeed>>;
export type getPostByIdDto = z.infer<ReturnType<typeof postById>>;
export type deletePostByIdDto = z.infer<ReturnType<typeof postById>>;
