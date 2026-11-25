import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { PostPrivacyEnum, PostReactionEnum } from "../enum";
import { IComment } from "./comment.interface";

export interface IPostReaction {
  createdBy: mongoose.Types.ObjectId | IUser;
  reaction: PostReactionEnum;

  createdAt: Date;
  updatedAt: Date;
}

// DON'T FORGET TO ADD THE COMMENTS ONCE YOU CREATE THE COMMENT MODEL

export interface IPost {
  createdBy: mongoose.Types.ObjectId | IUser;
  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  reactions?: IPostReaction[];
  comments?: (mongoose.Types.ObjectId | IComment)[];
  sharedBy?: mongoose.Types.ObjectId[] | IUser[];
  allowShare: boolean;
  privacy: PostPrivacyEnum;
  folderId: number;

  createdAt: Date;
  updatedAt: Date;
}
