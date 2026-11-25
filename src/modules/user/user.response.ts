import mongoose from "mongoose";
import { GenderEnum, RoleEnum, UserVisibilityEnum } from "../../common/enum";
import { HUser } from "../../DB/models";

export interface IUserResponse {
  _id: mongoose.Types.ObjectId | string;
  username: string | undefined;
  email: string;
  phone: string | undefined;
  image: string | undefined;
  coverImages: string[] | undefined;
  gender: GenderEnum | undefined;
  role: RoleEnum | undefined;
  twoStepVerification: boolean;
  visibility: UserVisibilityEnum | undefined;
  createdAt: Date | undefined;
  updatedAt: Date | undefined;
}

export const userResponse = (user: HUser): IUserResponse => {
  return {
    _id: user._id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    image: user.image,
    coverImages: user.coverImages,
    gender: user.gender,
    role: user.role,
    twoStepVerification: user.twoStepVerification ?? false,
    visibility: user.visibility,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};
