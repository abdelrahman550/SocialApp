import { NotificationModel } from "../../DB/models";
import { INotification } from "../interface";
import { DatabaseRepository } from "./base.repository";

export class NotificationRepository extends DatabaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }
}
