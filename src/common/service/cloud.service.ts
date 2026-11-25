import {
  CompleteMultipartUploadCommandOutput,
  DeleteObjectCommand,
  DeleteObjectCommandOutput,
  DeleteObjectsCommand,
  DeleteObjectsCommandOutput,
  GetObjectCommand,
  GetObjectCommandOutput,
  ListObjectsV2Command,
  ListObjectsV2CommandOutput,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  APPLICATION_NAME,
  AWS_ACCESS_KEY_ID,
  AWS_BUCKET_NAME,
  AWS_REGION,
  AWS_SECRET_ACCESS_KEY,
} from "../../config";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import { TypeFile } from "../types";
import { Progress, Upload } from "@aws-sdk/lib-storage";

export class CloudService {
  private cloudClient: S3Client;
  constructor() {
    this.cloudClient = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadAsset({
    Bucket = AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    file,
    folder = "general",
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    file: TypeFile;
    folder?: string;
  }): Promise<string> {
    const Key = `${APPLICATION_NAME}/${folder}/${randomUUID()}_${file.originalname}`;
    const command = new PutObjectCommand({
      Bucket,
      Key,
      ACL,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await this.cloudClient.send(command);

    if (!command.input.Key) {
      throw new BadRequestException("Failed to upload this asset");
    }

    return command.input.Key;
  }

  async uploadLargeAsset({
    Bucket = AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    file,
    folder = "general",
    partSize = 5,
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    file: TypeFile;
    folder?: string;
    partSize?: number;
  }): Promise<CompleteMultipartUploadCommandOutput> {
    const Key = `${APPLICATION_NAME}/${folder}/${randomUUID()}_${file.originalname}`;
    const upload = new Upload({
      client: this.cloudClient,
      params: {
        Bucket,
        Key,
        ACL,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
      partSize: partSize * 1024 * 1024,
    });

    upload.on("httpUploadProgress", (progress: Progress) => {
      console.log(
        `Large file upload is at ${((progress.loaded as number) / (progress.total as number)) * 100}%`,
      );
    });

    return await upload.done();
  }

  async uploadMultipleAssets({
    Bucket = AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    files,
    folder = "general",
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    files: TypeFile[];
    folder?: string;
  }): Promise<string[]> {
    let urls: string[] = await Promise.all(
      files.map((file) => this.uploadAsset({ file, ACL, Bucket, folder })),
    );

    return urls;
  }

  async uploadMultipleLargeAssets({
    Bucket = AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    files,
    folder = "general",
    partSize = 5,
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    files: TypeFile[];
    folder?: string;
    partSize?: number;
  }): Promise<string[]> {
    const result = await Promise.all(
      files.map((file) =>
        this.uploadLargeAsset({ file, ACL, Bucket, folder, partSize }),
      ),
    );

    return result.map((file) => file.Key) as string[];
  }

  async getAsset({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });

    return await this.cloudClient.send(command);
  }

  async deleteAsset({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<DeleteObjectCommandOutput> {
    const command = new DeleteObjectCommand({
      Bucket,
      Key,
    });

    return await this.cloudClient.send(command);
  }

  async deleteMultipleAssets({
    Bucket = AWS_BUCKET_NAME,
    Keys,
  }: {
    Bucket?: string;
    Keys: string[];
  }): Promise<DeleteObjectsCommandOutput> {
    const command = new DeleteObjectsCommand({
      Bucket,
      Delete: {
        Objects: Keys.map((key) => {
          return { Key: key };
        }),
      },
    });

    return await this.cloudClient.send(command);
  }

  async listFolderDirs({
    Bucket = AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<ListObjectsV2CommandOutput> {
    const command = new ListObjectsV2Command({
      Bucket,
      Prefix: `${APPLICATION_NAME}/${Prefix}`,
    });

    return await this.cloudClient.send(command);
  }

  async deleteFolderByPrefix({
    Bucket = AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<DeleteObjectsCommandOutput> {
    console.log("🚀 ~ CloudService ~ deleteFolderByPrefix ~ Prefix:", Prefix);
    const { Contents } = await this.listFolderDirs({ Bucket, Prefix });
    console.log(
      "🚀 ~ CloudService ~ deleteFolderByPrefix ~ Contents:",
      Contents,
    );
    const Keys = Contents?.map((ele) => ele.Key as string) || [];
    return await this.deleteMultipleAssets({ Keys, Bucket });
  }
}

export const cloudService = new CloudService();
