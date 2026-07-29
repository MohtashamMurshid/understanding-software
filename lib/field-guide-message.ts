import type { UIMessage } from "ai";
import {
  artifactFigureStateSchema,
  artifactGenerationStatusSchema,
  artifactSchema,
  artifactSectionStateSchema,
  artifactStructureSchema,
  type Artifact,
  type ArtifactFigureState,
  type ArtifactGenerationStatus,
  type ArtifactSectionDelta,
  type ArtifactSectionState,
  type ArtifactStructure,
} from "@/lib/artifact-schema";

export type FieldGuideData = {
  artifactStructure: ArtifactStructure;
  artifactSection: ArtifactSectionState;
  artifactSectionDelta: ArtifactSectionDelta;
  artifactFigure: ArtifactFigureState;
  artifactStatus: ArtifactGenerationStatus;
};

/**
 * The legacy tool type stays here so existing in-memory chat messages created
 * by the earlier one-shot workflow can still render until the user resets.
 */
export type FieldGuideTools = {
  createIllustratedChapter: {
    input: unknown;
    output: unknown;
  };
};

export type FieldGuideMessage = UIMessage<
  unknown,
  FieldGuideData,
  FieldGuideTools
>;

export function artifactFromMessages(
  messages: readonly FieldGuideMessage[],
): Artifact | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const artifact = artifactFromMessage(messages[index]!);
    if (artifact) return artifact;
  }
  return undefined;
}

export function artifactFromMessage(
  message: FieldGuideMessage,
): Artifact | undefined {
  let structure: ArtifactStructure | undefined;
  let generation: ArtifactGenerationStatus | undefined;
  const sectionStates = new Map<string, ArtifactSectionState>();
  const figureStates = new Map<string, ArtifactFigureState>();

  for (const part of message.parts) {
    if (part.type === "data-artifactStructure") {
      const parsed = artifactStructureSchema.safeParse(part.data);
      if (parsed.success) structure = parsed.data;
    } else if (part.type === "data-artifactSection") {
      const parsed = artifactSectionStateSchema.safeParse(part.data);
      if (parsed.success) sectionStates.set(parsed.data.sectionId, parsed.data);
    } else if (part.type === "data-artifactFigure") {
      const parsed = artifactFigureStateSchema.safeParse(part.data);
      if (parsed.success) figureStates.set(parsed.data.figureId, parsed.data);
    } else if (part.type === "data-artifactStatus") {
      const parsed = artifactGenerationStatusSchema.safeParse(part.data);
      if (parsed.success) generation = parsed.data;
    }
  }

  if (!structure) return undefined;

  return artifactSchema.parse({
    ...structure,
    sectionStates: structure.sections.map(
      (section) =>
        sectionStates.get(section.id) ?? {
          artifactId: structure.id,
          sectionId: section.id,
          status: "queued",
          content: "",
        },
    ),
    figureStates: structure.figures.map(
      (figure) =>
        figureStates.get(figure.id) ?? {
          artifactId: structure.id,
          figureId: figure.id,
          status: "queued",
        },
    ),
    generation:
      generation ??
      ({
        artifactId: structure.id,
        phase: "drafting",
        completedSections: 0,
        totalSections: structure.sections.length,
        completedFigures: 0,
        totalFigures: structure.figures.length,
        message: "Populating the planned artifact",
      } satisfies ArtifactGenerationStatus),
  });
}

export function isArtifactComplete(artifact: Artifact): boolean {
  return artifact.generation?.phase === "complete";
}
