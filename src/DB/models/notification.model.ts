import mongoose, { HydratedDocument } from "mongoose";
import { INotification } from "../../common/interface";
import { NotificationTypeEnum } from "../../common/enum";

const notificationSchema = new mongoose.Schema<INotification>(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    targetId: mongoose.Schema.Types.ObjectId,

    type: {
      type: Number,
      enum: NotificationTypeEnum,
      default: NotificationTypeEnum.GENERAL,
    },

    isRead: {
      type: Boolean,
      default: false,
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

export const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", notificationSchema);

export type HNotification = HydratedDocument<INotification>;
