import mongoose, { HydratedDocument } from "mongoose";
import { CommentReactionEnum } from "../../common/enum";
import { IComment, ICommentReaction } from "../../common/interface";

const reactionSchema = new mongoose.Schema<ICommentReaction>(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reaction: {
      type: Number,
      enum: CommentReactionEnum,
      default: CommentReactionEnum.LIKE,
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

const commentSchema = new mongoose.Schema<IComment>(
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

    reactions: [reactionSchema],
    folderId: {
      type: Number,
      required: true,
    },

    parentPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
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

export const CommentModel =
  mongoose.models.Comment || mongoose.model<IComment>("Comment", commentSchema);

export type HComment = HydratedDocument<IComment>;
