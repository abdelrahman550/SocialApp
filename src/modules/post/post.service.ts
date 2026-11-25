import { PostPrivacyEnum } from "../../common/enum";
import { BadRequestException, NotFoundException } from "../../common/exception";
import { IPagination, IPost } from "../../common/interface";
import {
  CommentRepository,
  FollowRequestRepository,
  PostRepository,
  UserRepository,
} from "../../common/repository";
import { cloudService, CloudService } from "../../common/service";
import { TypeFile } from "../../common/types";
import { createOtp, toObjectId } from "../../common/utils";
import { HUser } from "../../DB/models";
import {
  CreatePostDto,
  deletePostByIdDto,
  getPostByIdDto,
  GetUserFeedDto,
  UpdatePostDto,
} from "./dto/post.dto";

export class PostService {
  private readonly userRepository: UserRepository;
  private readonly postRepository: PostRepository;
  private readonly cloudService: CloudService;
  private readonly followRequestRepository: FollowRequestRepository;
  private readonly commentRepository: CommentRepository;

  constructor() {
    this.cloudService = cloudService;
    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
    this.followRequestRepository = new FollowRequestRepository();
    this.commentRepository = new CommentRepository();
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

  async createPost(
    user: HUser,
    { allowShare, privacy, content, mentions }: CreatePostDto["body"],
    files?: TypeFile[],
  ): Promise<IPost> {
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
        folder: `Post/${folderId}`,
      });
    }
    const post = await this.postRepository.createOne({
      data: {
        createdBy: user._id,
        content,
        allowShare,
        privacy,
        mentions,
        folderId,
        attachments,
      },
    });

    return post.toJSON();
  }

  async updatePost(
    { postId }: UpdatePostDto["params"],
    user: HUser,
    {
      allowShare,
      privacy,
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: UpdatePostDto["body"],
    files: TypeFile[] = [],
  ): Promise<IPost> {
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

    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
    });

    if (!post) {
      throw new NotFoundException("Invalid postId");
    }

    removeAttachments = removeAttachments.filter((ele) =>
      post.attachments.includes(ele),
    );

    const postAttachmentsLength =
      post.attachments.length + files?.length - removeAttachments.length;

    if (postAttachmentsLength > 5) {
      throw new BadRequestException(
        "Post can not have more than 5 attachments",
      );
    }

    let newAttachments: string[] = [];

    if (files?.length) {
      newAttachments = await this.cloudService.uploadMultipleAssets({
        files,
        folder: `Post/${post.folderId}`,
      });
    }

    const postContent = content ?? post.content;

    if (!postContent?.length && postAttachmentsLength < 1) {
      throw new BadRequestException("Post can not be empty");
    }

    const updatedPost = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
      update: [
        {
          $set: {
            content: postContent,
            allowShare: allowShare ?? post.allowShare,
            privacy: privacy ?? post.privacy,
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

    if (!updatedPost) {
      if (newAttachments?.length) {
        await this.cloudService.deleteMultipleAssets({ Keys: newAttachments });
      }

      if (removeAttachments?.length) {
        await this.cloudService.deleteMultipleAssets({
          Keys: removeAttachments,
        });
      }
      throw new NotFoundException("Invalid post");
    }

    return updatedPost;
  }

  async getUserFeed(
    { limit = 5, page = 1 }: GetUserFeedDto["query"],
    user: HUser,
  ): Promise<IPagination<IPost>> {
    const posts = await this.postRepository.paginate({
      filter: {
        ...this.getFeedPrivacy(user),
      },
      page,
      size: limit,
    });

    return posts;
  }

  async getUserPosts(
    { limit = 5, page = 1 }: GetUserFeedDto["query"],
    user: HUser,
  ): Promise<IPagination<IPost>> {
    const posts = await this.postRepository.paginate({
      filter: {
        createdBy: user._id,
      },
      page,
      size: limit,
    });

    return posts;
  }

  async getPostById(
    { postId }: getPostByIdDto["params"],
    user: HUser,
  ): Promise<IPost> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        ...this.getFeedPrivacy(user),
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return post;
  }

  async deletePostById(
    { postId }: deletePostByIdDto["params"],
    user: HUser,
  ): Promise<void> {
    const post = await this.postRepository.findOneAndDelete({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    await this.commentRepository.deleteMany({
      filter: {
        parentPost: postId,
      },
    });

    if (post?.attachments?.length) {
      await this.cloudService.deleteMultipleAssets({
        Keys: post.attachments,
      });
    }

    return;
  }
}

export const postService = new PostService();
