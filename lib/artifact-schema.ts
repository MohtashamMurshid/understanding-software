import { z } from "zod";

export const imageBriefSchema = z.object({
  id: z.string().min(1),
  purpose: z.string().min(1),
  prompt: z.string().min(20),
  alt: z.string().min(1),
  caption: z.string().min(1),
  aspectRatio: z.enum(["landscape", "square", "portrait"]),
});

export const articleCoreSchema = z.object({
  kicker: z.string().min(1),
  title: z.string().min(1),
  deck: z.string().min(1),
  lede: z.array(z.string().min(1)).min(1).max(3),
  readingTime: z.string().min(1),
  sections: z
    .array(
      z.object({
        id: z.string().min(1),
        number: z.string().min(1),
        heading: z.string().min(1),
        paragraphs: z.array(z.string().min(1)).min(1),
        figureId: z.string().min(1).optional(),
        pullQuote: z.string().min(1).optional(),
      }),
    )
    .min(2)
    .max(6),
});

export const documentDraftSchema = z.object({
  article: articleCoreSchema,
  imageBriefs: z.array(imageBriefSchema).min(1).max(2),
});

export const generatedFigureSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  mediaType: z.string().min(1),
  alt: z.string().min(1),
  caption: z.string().min(1),
  prompt: z.string().min(1),
});

export const artifactSchema = articleCoreSchema.extend({
  figures: z.array(generatedFigureSchema).min(1).max(2),
});

export type Artifact = z.infer<typeof artifactSchema>;
export type DocumentDraft = z.infer<typeof documentDraftSchema>;
export type GeneratedFigure = z.infer<typeof generatedFigureSchema>;
