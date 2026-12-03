import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { NotificationTypeEnum } from "../enum";

export interface INotification {
  recipientId: mongoose.Types.ObjectId | IUser;
  senderId: mongoose.Types.ObjectId | IUser;
  type: NotificationTypeEnum;
  targetId?: mongoose.Types.ObjectId;
  isRead: boolean;

  createdAt: Date;
  updatedAt: Date;
}
