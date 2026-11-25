import { PostPrivacyEnum } from "../../common/enum";
import { BadRequestException, NotFoundException } from "../../common/exception";
import { IComment, IPagination } from "../../common/interface";
import {
  CommentRepository,
  FollowRequestRepository,
  PostRepository,
  UserRepository,
} from "../../common/repository";
import { cloudService, CloudService } from "../../common/service";
import { TypeFile } from "../../common/types";
import { createOtp, toObjectId } from "../../common/utils";
import { HPost, HUser } from "../../DB/models";
import {
  CreateCommentDto,
  DeleteCommentByIdDto,
  GetAllPostCommentsByIdDto,
  GetCommentByIdDto,
  UpdateCommentDto,
} from "./dto/comment.dto";

export class CommentService {
  private readonly userRepository: UserRepository;
  private readonly postRepository: PostRepository;
  private readonly commentRepository: CommentRepository;
  private readonly cloudService: CloudService;
  private readonly followRequestRepository: FollowRequestRepository;

  constructor() {
    this.cloudService = cloudService;
    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
    this.commentRepository = new CommentRepository();
    this.followRequestRepository = new FollowRequestRepository();
  }

  private getFeedPrivacy(user: HUser) {
    return {
      $or: [
        { privacy: PostPrivacyEnum.PUBLIC },
        { privacy: PostPrivacyEnum.ONLY_ME, createdBy: user._id },
        {
          privacy: PostPrivacyEnum.FOLLOWERS,
          createdBy: { $in: [user._id, ...user.following] },
        },
      ],
    };
  }

  async createComment(
    user: HUser,
    { content, mentions, parentPost }: CreateCommentDto["body"],
    files?: TypeFile[],
  ): Promise<IComment> {
    const targetPost = await this.postRepository.findOne({
      filter: {
        _id: parentPost,
        ...this.getFeedPrivacy(user),
      },
      options: {},
    });

    if (!targetPost) {
      throw new NotFoundException("Invalid parentPost");
    }

    const folderId = createOtp();
    let attachments: string[] = [];

    if (
      mentions?.length &&
      (
        await this.userRepository.find({
          filter: {
            _id: { $in: mentions },
          },
        })
      ).length != mentions.length
    ) {
      throw new NotFoundException("Some of the mentioned users do not exist");
    }

    if (files?.length) {
      attachments = await this.cloudService.uploadMultipleAssets({
        files,
        folder: `Post/${targetPost.folderId}/Comments/${folderId}`,
      });
    }

    const comment = await this.commentRepository.createOne({
      data: {
        createdBy: user._id,
        content,
        mentions,
        folderId,
        attachments,
        parentPost,
      },
    });

    if (comment) {
      targetPost.comments?.push(comment._id);
      await targetPost.save();
    }

    return comment.toJSON();
  }

  async updateComment(
    { commentId }: UpdateCommentDto["params"],
    user: HUser,
    {
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: UpdateCommentDto["body"],
    files: TypeFile[] = [],
  ): Promise<IComment> {
    if (
      mentions?.length &&
      (
        await this.userRepository.find({
          filter: {
            _id: { $in: mentions },
          },
        })
      ).length != mentions.length
    ) {
      throw new NotFoundException("Some of the mentioned users do not exist");
    }

    if (
      removeMentions?.length &&
      (
        await this.userRepository.find({
          filter: {
            _id: { $in: removeMentions },
          },
        })
      ).length != removeMentions.length
    ) {
      throw new NotFoundException("Some of the mentioned users do not exist");
    }

    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
      options: {},
    });

    if (!comment) {
      throw new NotFoundException("Invalid commentId");
    }

    const targetPost = (await this.postRepository.findOne({
      filter: {
        _id: comment.parentPost,
        ...this.getFeedPrivacy(user),
      },
      options: {},
    })) as HPost;

    if (!targetPost) {
      throw new NotFoundException("Comment parentPost is no longer available");
    }

    removeAttachments = removeAttachments.filter((ele) =>
      comment.attachments.includes(ele),
    );

    const commentAttachmentsLength =
      comment.attachments.length + files?.length - removeAttachments.length;

    if (commentAttachmentsLength > 5) {
      throw new BadRequestException(
        "comment can not have more than 5 attachments",
      );
    }

    let newAttachments: string[] = [];

    if (files?.length) {
      newAttachments = await this.cloudService.uploadMultipleAssets({
        files,
        folder: `Post/${targetPost.folderId}/Comments/${comment.folderId}`,
      });
    }

    const commentContent = content ?? comment.content;

    if (!commentContent?.length && commentAttachmentsLength < 1) {
      throw new BadRequestException("Comment can not be empty");
    }

    const updatedComment = await this.commentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
      update: [
        {
          $set: {
            content: commentContent,
            mentions: {
              $setUnion: [
                {
                  $setDifference: [
                    "$mentions",
                    removeMentions.map((ele) => toObjectId(ele)),
                  ],
                },

                mentions.map((ele) => toObjectId(ele)),
              ],
            },
            attachments: {
              $setUnion: [
                {
                  $setDifference: ["$attachments", removeAttachments],
                },

                newAttachments,
              ],
            },
          },
        },
      ],
    });

    if (!updatedComment) {
      if (newAttachments?.length) {
        await this.cloudService.deleteMultipleAssets({ Keys: newAttachments });
      }

      if (removeAttachments?.length) {
        await this.cloudService.deleteMultipleAssets({
          Keys: removeAttachments,
        });
      }
      throw new NotFoundException("Invalid comment");
    }

    return updatedComment;
  }

  async getAllPostCommentsById(
    { postId }: GetAllPostCommentsByIdDto["params"],
    { limit = 5, page = 1 }: GetAllPostCommentsByIdDto["query"],
    user: HUser,
  ): Promise<IPagination<IComment>> {
    const targetPost = (await this.postRepository.findOne({
      filter: {
        _id: postId,
        ...this.getFeedPrivacy(user),
      },
      options: {},
    })) as HPost;

    if (!targetPost) {
      throw new NotFoundException("Invalid postId");
    }

    const comments = await this.commentRepository.paginate({
      filter: {
        parentPost: postId,
      },
      page,
      size: limit,
    });

    return comments;
  }

  async getCommentById(
    { commentId, postId }: GetCommentByIdDto["params"],
    user: HUser,
  ): Promise<IComment> {
    const targetPost = (await this.postRepository.findOne({
      filter: {
        _id: postId,
        ...this.getFeedPrivacy(user),
      },
      options: {},
    })) as HPost;

    if (!targetPost) {
      throw new NotFoundException("Invalid postId");
    }

    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        parentPost: postId,
      },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    return comment;
  }

  async deleteCommentById(
    { commentId, postId }: DeleteCommentByIdDto["params"],
    user: HUser,
  ): Promise<void> {
    const targetPost = (await this.postRepository.findOne({
      filter: {
        _id: postId,
        ...this.getFeedPrivacy(user),
      },
      options: {},
    })) as HPost;

    if (!targetPost) {
      throw new NotFoundException("Invalid postId");
    }

    const targetComment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        parentPost: postId,
      },
    });

    if (!targetComment) {
      throw new NotFoundException("Comment not found");
    }

    if (
      targetPost.createdBy.toString() !== user._id.toString() &&
      targetComment.createdBy.toString() !== user._id.toString()
    ) {
      throw new NotFoundException("Comment not found");
    }

    if (
      targetPost.createdBy.toString() == user._id.toString() ||
      targetComment.createdBy.toString() == user._id.toString()
    ) {
      const comment = await this.commentRepository.findOneAndDelete({
        filter: {
          _id: commentId,
          parentPost: postId,
        },
      });

      if (!comment) {
        throw new NotFoundException("Comment not found");
      }

      targetPost.comments = (targetPost?.comments ?? []).filter(
        (id) => id.toString() !== comment._id.toString(),
      );

      await targetPost.save();

      if (comment?.attachments?.length) {
        await this.cloudService.deleteMultipleAssets({
          Keys: comment.attachments,
        });
      }
    }

    return;
  }
}

export const commentService = new CommentService();
