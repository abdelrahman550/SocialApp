import cors from "cors";
import express from "express";
import { pipeline } from "node:stream";
import { promisify } from "node:util";
import { NotFoundException } from "./common/exception";
import {
  cacheService,
  cloudService,
  notificationService,
} from "./common/service";
import { APPLICATION_NAME, PORT } from "./config";
import { bootstrapDB } from "./DB/connection.db";
import {
  CommentModel,
  FollowRequestModel,
  NotificationModel,
  PostModel,
  UserModel,
} from "./DB/models";
import { globalErrorHandling } from "./middleware";
import {
  authenticationController,
  commentController,
  postController,
  userController,
} from "./modules";
const s3ResponsePipe = promisify(pipeline);

const app: express.Application = express();

app.use(express.json(), cors());

app.get(
  "/uploads/*path",
  async (req: express.Request, res: express.Response) => {
    const Key = (req.params.path as string[]).join("/");
    const { Body } = await cloudService.getAsset({ Key });
    res.set("Cross-Origin-Resource-Policy");

    const {
      download = "false",
      filename = (req.params.path as string[]).pop(),
    } = req.query as {
      download?: "true" | "false";
      filename?: string;
    };

    if (download == "true") {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`,
      );
    }

    return await s3ResponsePipe(Body as NodeJS.ReadableStream, res);
  },
);

app.all(
  "/",
  (req: express.Request, res: express.Response): express.Response => {
    return res
      .status(200)
      .send({ message: `Welcome to ${APPLICATION_NAME} API` });
  },
);

app.post(
  "/send-notification",
  async (req: express.Request, res: express.Response): Promise<any> => {
    const token = req.body.token;
    await notificationService.sendNotification({
      token,
      notification: {
        title: "Title test",
        body: "Bruh",
      },
    });
    return res.status(200).send({ message: `Notification handled` });
  },
);
app.use("/assets", express.static("./assets"));

app.use("/auth", authenticationController);
app.use("/users", userController);
app.use("/posts", postController);
app.use("/comments", commentController);

app.all(
  "/{*path}",
  (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ): void => {
    next(new NotFoundException("Invalid app route"));
  },
);

app.use(globalErrorHandling);

async function bootstrap(): Promise<void> {
  try {
    await bootstrapDB();
    await cacheService.connect();

    await UserModel.syncIndexes();
    await FollowRequestModel.syncIndexes();
    await PostModel.syncIndexes();
    await CommentModel.syncIndexes();
    await NotificationModel.syncIndexes();

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
    server.on("error", (error: Error) => {
      console.error("HTTP server error:", error);
      process.exit(1);
    });
  } catch (error: unknown) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
}

void bootstrap();
