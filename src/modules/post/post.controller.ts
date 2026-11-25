import { NextFunction, Request, Response, Router } from "express";
import {
  authentication,
  multerUpload,
  responseFormatter,
  validation,
} from "../../middleware";
import { postService } from "./post.service";
import * as validators from "./post.validation";
import { TypeFile } from "../../common/types";
import { fileTypeValidation, localFileUpload } from "../../common/utils/multer";
import { StorageApproachEnum } from "../../common/enum";
import { IPagination, IPost, IResponse } from "../../common/interface";
import { UpdatePostDto } from "./dto/post.dto";

const router = Router({ strict: true, caseSensitive: true });

router.get(
  "/",
  authentication(),
  validation(validators.getUserFeed),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPagination<IPost>>> => {
      const data = await postService.getUserFeed(req.validate.query, req.user);
      return { data };
    },
  ),
);

router.get(
  "/my-posts",
  authentication(),
  validation(validators.getUserFeed),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPagination<IPost>>> => {
      const data = await postService.getUserPosts(req.validate.query, req.user);
      return { data };
    },
  ),
);

router.get(
  "/:postId",
  authentication(),
  validation(validators.postById),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPost>> => {
      const data = await postService.getPostById(req.validate.params, req.user);
      return { data };
    },
  ),
);

router.delete(
  "/:postId",
  authentication(),
  validation(validators.postById),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse> => {
      await postService.deletePostById(req.validate.params, req.user);
      return { message: "Post deleted successfully" };
    },
  ),
);

router.post(
  "/",
  authentication(),
  multerUpload({
    multerMiddleware: localFileUpload({
      storageApproach: StorageApproachEnum.MEMORY,
    }).array("attachments", 5),
    validation: fileTypeValidation.images,
    isRequired: false,
  }),
  validation(validators.createPost),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPost>> => {
      const data = await postService.createPost(
        req.user,
        req.validate.body,
        req.files as TypeFile[],
      );
      return { data, message: "Post created successfully" };
    },
  ),
);

router.patch(
  "/:postId",
  authentication(),
  multerUpload({
    multerMiddleware: localFileUpload({
      storageApproach: StorageApproachEnum.MEMORY,
    }).array("attachments", 5),
    validation: fileTypeValidation.images,
    isRequired: false,
  }),
  validation(validators.updatePost),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPost>> => {
      const data = await postService.updatePost(
        req.params as UpdatePostDto["params"],
        req.user,
        req.validate.body,
        req.files as TypeFile[],
      );
      return { data, message: "Post updated successfully" };
    },
  ),
);

export default router;
