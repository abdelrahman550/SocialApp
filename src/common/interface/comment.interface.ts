import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { CommentReactionEnum } from "../enum";
import { IPost } from "./post.interface";

export interface ICommentReaction {
  createdBy: mongoose.Types.ObjectId | IUser;
  reaction: CommentReactionEnum;

  createdAt: Date;
  updatedAt: Date;
}

export interface IComment {
  createdBy: mongoose.Types.ObjectId | IUser;
  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  reactions?: ICommentReaction[];
  folderId: number;
  parentPost: mongoose.Types.ObjectId | IPost;

  createdAt: Date;
  updatedAt: Date;
}
