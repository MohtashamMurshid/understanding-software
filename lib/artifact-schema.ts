import { z } from "zod";

const stableIdSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const aspectRatioSchema = z.enum(["landscape", "square", "portrait"]);
export const workActionSchema = z.enum(["write", "keep"]);

export const artifactSectionPlanSchema = z.object({
  id: stableIdSchema,
  eyebrow: z.string().min(1).max(32),
  heading: z.string().min(1).max(120),
  purpose: z.string().min(1).max(320),
  kind: z.enum(["opening", "body", "closing"]),
  targetParagraphs: z.number().int().min(1).max(5),
  figureIds: z.array(stableIdSchema).max(2),
  action: workActionSchema,
});

export const artifactFigurePlanSchema = z.object({
  id: stableIdSchema,
  sectionId: stableIdSchema,
  purpose: z.string().min(1).max(320),
  prompt: z.string().min(20),
  alt: z.string().min(1).max(240),
  caption: z.string().min(1).max(320),
  aspectRatio: aspectRatioSchema,
  action: z.enum(["generate", "keep"]),
});

export const artifactPlanOutputSchema = z.object({
  kicker: z.string().min(1).max(80),
  title: z.string().min(1).max(160),
  deck: z.string().min(1).max(320),
  readingTime: z.string().min(1).max(32),
  revisionSummary: z.string().min(1).max(320),
  sections: z.array(artifactSectionPlanSchema).min(2).max(8),
  figures: z.array(artifactFigurePlanSchema).max(4),
});

export const artifactStructureSchema = artifactPlanOutputSchema.extend({
  id: z.string().min(1),
  version: z.number().int().positive(),
});

export const artifactSectionStateSchema = z.object({
  artifactId: z.string().min(1),
  sectionId: stableIdSchema,
  status: z.enum(["queued", "streaming", "complete", "error"]),
  content: z.string(),
  error: z.string().optional(),
});

export const artifactSectionDeltaSchema = z.object({
  artifactId: z.string().min(1),
  sectionId: stableIdSchema,
  delta: z.string().min(1),
});

export const artifactFigureStateSchema = z.object({
  artifactId: z.string().min(1),
  figureId: stableIdSchema,
  status: z.enum(["queued", "generating", "complete", "error"]),
  url: z.string().optional(),
  mediaType: z.string().optional(),
  error: z.string().optional(),
});

export const artifactGenerationStatusSchema = z.object({
  artifactId: z.string().min(1).optional(),
  phase: z.enum(["planning", "drafting", "complete", "error"]),
  completedSections: z.number().int().nonnegative(),
  totalSections: z.number().int().nonnegative(),
  completedFigures: z.number().int().nonnegative(),
  totalFigures: z.number().int().nonnegative(),
  message: z.string().min(1),
});

export const artifactSchema = artifactStructureSchema.extend({
  sectionStates: z.array(artifactSectionStateSchema),
  figureStates: z.array(artifactFigureStateSchema),
  generation: artifactGenerationStatusSchema,
});

export type Artifact = z.infer<typeof artifactSchema>;
export type ArtifactFigurePlan = z.infer<typeof artifactFigurePlanSchema>;
export type ArtifactFigureState = z.infer<typeof artifactFigureStateSchema>;
export type ArtifactGenerationStatus = z.infer<
  typeof artifactGenerationStatusSchema
>;
export type ArtifactPlanOutput = z.infer<typeof artifactPlanOutputSchema>;
export type ArtifactSectionDelta = z.infer<
  typeof artifactSectionDeltaSchema
>;
export type ArtifactSectionPlan = z.infer<typeof artifactSectionPlanSchema>;
export type ArtifactSectionState = z.infer<typeof artifactSectionStateSchema>;
export type ArtifactStructure = z.infer<typeof artifactStructureSchema>;
