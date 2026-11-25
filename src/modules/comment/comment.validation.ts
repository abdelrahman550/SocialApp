import { z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const createComment = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        mentions: z
          .array(generalValidationFields.mongoId(lang))
          .min(1)
          .max(5)
          .optional(),
        content: z.string().min(5).max(50000).optional(),
        parentPost: generalValidationFields.mongoId(lang),
      }),
      files: generalValidationFields.file(lang).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body?.content?.length && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Comment content is required",
        });
      }

      if (data.body?.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

export const updateComment = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        commentId: generalValidationFields.mongoId(lang),
      }),
      body: z.strictObject({
        mentions: z
          .array(generalValidationFields.mongoId(lang))
          .min(1)
          .max(5)
          .optional(),
        removeMentions: z
          .array(generalValidationFields.mongoId(lang))
          .min(1)
          .optional(),
        content: z.string().min(5).max(50000).optional(),
        removeAttachments: z.array(z.string()).min(1).optional(),
      }),
      files: generalValidationFields.file(lang).optional(),
    })
    .superRefine((data, ctx) => {
      if (data.body?.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }

      if (data.body?.removeMentions?.length) {
        data.body.removeMentions = [...new Set(data.body.removeMentions)];
      }

      if (data.body?.removeAttachments?.length) {
        data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
      }
    });
};

// export const getUserFeed = (lang: LanguageEnum) => {
//   return z.object({
//     query: z.strictObject({
//       page: z.coerce.number().min(1).optional(),
//       limit: z.coerce.number().min(1).optional(),
//     }),
//   });
// };

export const getAllPostCommentsById = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.mongoId(lang),
    }),
    query: z.strictObject({
      page: z.coerce.number().min(1).optional(),
      limit: z.coerce.number().min(1).optional(),
    }),
  });
};

export const commentById = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.mongoId(lang),
      postId: generalValidationFields.mongoId(lang),
    }),
  });
};
