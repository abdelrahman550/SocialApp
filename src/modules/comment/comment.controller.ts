import { NextFunction, Request, Response, Router } from "express";
import {
  authentication,
  multerUpload,
  responseFormatter,
  validation,
} from "../../middleware";
import { fileTypeValidation, localFileUpload } from "../../common/utils/multer";
import { StorageApproachEnum } from "../../common/enum";
import * as validators from "./comment.validation";
import { IComment, IPagination, IResponse } from "../../common/interface";
import { commentService } from "./comment.service";
import { TypeFile } from "../../common/types";
import { UpdateCommentDto } from "./dto/comment.dto";

const router = Router({ strict: true, caseSensitive: true });

// router.get(
//   "/",
//   authentication(),
//   validation(validators.getUserFeed),
//   responseFormatter(
//     async (
//       req: Request,
//       res: Response,
//       next: NextFunction,
//     ): Promise<IResponse<IPagination<IPost>>> => {
//       const data = await postService.getUserFeed(req.validate.query, req.user);
//       return { data };
//     },
//   ),
// );

// router.get(
//   "/my-posts",
//   authentication(),
//   validation(validators.getUserFeed),
//   responseFormatter(
//     async (
//       req: Request,
//       res: Response,
//       next: NextFunction,
//     ): Promise<IResponse<IPagination<IPost>>> => {
//       const data = await postService.getUserPosts(req.validate.query, req.user);
//       return { data };
//     },
//   ),
// );

router.get(
  "/:postId",
  authentication(),
  validation(validators.getAllPostCommentsById),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPagination<IComment>>> => {
      const data = await commentService.getAllPostCommentsById(
        req.validate.params,
        req.validate.query,
        req.user,
      );
      return { data };
    },
  ),
);

// router.delete(
//   "/:postId",
//   authentication(),
//   validation(validators.postById),
//   responseFormatter(
//     async (
//       req: Request,
//       res: Response,
//       next: NextFunction,
//     ): Promise<IResponse> => {
//       await postService.deletePostById(req.validate.params, req.user);
//       return { message: "Post deleted successfully" };
//     },
//   ),
// );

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
  validation(validators.createComment),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.createComment(
        req.user,
        req.validate.body,
        req.files as TypeFile[],
      );
      return { data, message: "Comment created successfully" };
    },
  ),
);

router.patch(
  "/:commentId",
  authentication(),
  multerUpload({
    multerMiddleware: localFileUpload({
      storageApproach: StorageApproachEnum.MEMORY,
    }).array("attachments", 5),
    validation: fileTypeValidation.images,
    isRequired: false,
  }),
  validation(validators.updateComment),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.updateComment(
        req.params as UpdateCommentDto["params"],
        req.user,
        req.validate.body,
        req.files as TypeFile[],
      );
      return { data, message: "Comment updated successfully" };
    },
  ),
);

router.get(
  "/:postId/:commentId",
  authentication(),
  validation(validators.commentById),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.getCommentById(
        req.validate.params,
        req.user,
      );
      return { data };
    },
  ),
);

router.delete(
  "/:postId/:commentId",
  authentication(),
  validation(validators.commentById),
  responseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.deleteCommentById(
        req.validate.params,
        req.user,
      );
      return { message: "Comment deleted successfully" };
    },
  ),
);

export default router;
