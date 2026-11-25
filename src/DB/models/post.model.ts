import mongoose, { HydratedDocument } from "mongoose";
import { PostPrivacyEnum, PostReactionEnum } from "../../common/enum";
import { IPost, IPostReaction } from "../../common/interface/post.interface";

const reactionSchema = new mongoose.Schema<IPostReaction>(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reaction: {
      type: Number,
      enum: PostReactionEnum,
      default: PostReactionEnum.LIKE,
    },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);

const postSchema = new mongoose.Schema<IPost>(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length;
      },
    },

    attachments: [String],

    mentions: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
    },

    sharedBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
    },

    allowShare: {
      type: Boolean,
      default: true,
    },

    privacy: {
      type: Number,
      enum: PostPrivacyEnum,
      default: PostPrivacyEnum.PUBLIC,
    },

    reactions: [reactionSchema],
    folderId: {
      type: Number,
      required: true,
    },
    comments: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Comment",
    },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);

export const PostModel =
  mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);

export type HPost = HydratedDocument<IPost>;
