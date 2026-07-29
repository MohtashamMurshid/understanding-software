import "server-only";

import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import {
  generateImage,
  generateText,
  Output,
  streamText,
  type ModelMessage,
  type UIMessageStreamWriter,
} from "ai";
import {
  artifactPlanOutputSchema,
  type Artifact,
  type ArtifactFigurePlan,
  type ArtifactFigureState,
  type ArtifactGenerationStatus,
  type ArtifactPlanOutput,
  type ArtifactSectionDelta,
  type ArtifactSectionPlan,
  type ArtifactSectionState,
  type ArtifactStructure,
} from "@/lib/artifact-schema";
import type { FieldGuideMessage } from "@/lib/field-guide-message";

const WRITING_MODEL = openai("gpt-5.6-luna");
const SECTION_CONCURRENCY = 3;

const PLANNER_SYSTEM_PROMPT = `You are the structure editor for an illustrated,
long-form artifact about software and technology. Design the entire artifact before
any prose is written.

The user decides the subject; you decide the most useful structure. Choose the number,
order, and roles of sections, all headings, and whether zero to four explanatory
figures are useful. Prefer fewer, stronger sections. A figure must explain something
that prose cannot show as efficiently.

Write for a curious reader who may be non-technical without speaking down to them.
Build a clear mental model from first principles. Avoid generic AI language, hype,
throat-clearing, repetitive conclusions, and decorative images.

Stable IDs are lowercase kebab-case. Every figure sectionId must identify a section,
and every section figureIds entry must identify a figure. Figure prompts must request
editorial illustrations without embedded words, letters, numbers, logos, trademarks,
interface text, watermarks, or signatures.

For a revision, preserve the artifact ID outside this output and reuse section and
figure IDs wherever their conceptual role survives. Mark unchanged section content
as "keep"; mark content that must be generated or revised as "write". Likewise, mark
an unchanged existing figure as "keep" and a new or revised one as "generate".`;

const SECTION_SYSTEM_PROMPT = `You write one section inside a planned editorial
artifact. Follow the supplied purpose and the complete outline so this section fits
the whole without repeating neighboring sections. Explain from first principles with
precise verbs, concrete nouns, and physical metaphors whose limits are made clear.

Return only the section body. Use plain paragraphs separated by one blank line.
You may include at most one memorable pull quote as a separate paragraph beginning
with "> ". Do not return a heading, section number, markdown code fence, preface, or
conclusion about the writing process.`;

const IMAGE_STYLE = `Create an explanatory technical field-guide diagram in the exact
visual language of a precise SVG drafting plate.

Use only cobalt blue (#1747ff), pale cobalt tints, and a white
background. Build the subject from clean outlined geometry using isometric projection,
orthographic cutaways, exploded layers, cross-sections, grids, dotted axes, hatching,
small circular nodes, measurement ticks, and thin leader lines where useful. Use
consistent hairline strokes, slightly heavier silhouette edges, sparse flat blue fills,
large areas of untouched background, and crisp hidden-detail dashes.

The result must look like a carefully authored vector schematic from an industrial
design field guide: flat, exact, diagrammatic, restrained, and highly legible. It must
not look painterly, photographic, cinematic, hand-drawn, glossy, volumetrically
rendered, or like generic 3D illustration. No gradients, shadows, paper texture, warm
red, black ink, decorative scenery, or stock-art styling.`;

type WorkflowInput = {
  existingArtifact?: Artifact;
  latestRequest: string;
  plannerMessages: ModelMessage[];
  signal: AbortSignal;
  writer: UIMessageStreamWriter<FieldGuideMessage>;
};

export async function streamArtifactWorkflow({
  existingArtifact,
  latestRequest,
  plannerMessages,
  signal,
  writer,
}: WorkflowInput): Promise<void> {
  writeStatus(writer, {
    phase: "planning",
    completedSections: 0,
    totalSections: 0,
    completedFigures: 0,
    totalFigures: 0,
    message: existingArtifact
      ? "Planning an in-place revision"
      : "Designing the artifact structure",
  });

  const { output } = await generateText({
    abortSignal: signal,
    messages: plannerMessages,
    model: WRITING_MODEL,
    output: Output.object({
      name: "artifact_plan",
      description:
        "The complete structure, section responsibilities, and figure briefs for the artifact.",
      schema: artifactPlanOutputSchema,
    }),
    providerOptions: {
      openai: {
        reasoningEffort: "high",
      },
    },
    system: plannerSystemPrompt(existingArtifact),
  });

  const structure = createStructure(output, existingArtifact);
  const existingSections = new Map(
    existingArtifact?.sectionStates.map((section) => [
      section.sectionId,
      section,
    ]) ?? [],
  );
  const existingFigures = new Map(
    existingArtifact?.figureStates.map((figure) => [
      figure.figureId,
      figure,
    ]) ?? [],
  );

  writer.write({
    type: "data-artifactStructure",
    id: `structure:${structure.id}`,
    data: structure,
  });

  const planTextId = `chat-plan:${structure.id}:${structure.version}`;
  writer.write({ type: "text-start", id: planTextId });
  writer.write({
    type: "text-delta",
    id: planTextId,
    delta: existingArtifact
      ? `${structure.revisionSummary}\n\n`
      : `I’ve mapped this into ${structure.sections.length} sections${
          structure.figures.length > 0
            ? ` with ${structure.figures.length} supporting figure${structure.figures.length === 1 ? "" : "s"}`
            : ""
        }. I’ll build it below as it’s written.\n\n`,
  });
  writer.write({ type: "text-end", id: planTextId });

  const sectionStates = new Map<string, ArtifactSectionState>();
  for (const section of structure.sections) {
    const previous = existingSections.get(section.id);
    const keep = section.action === "keep" && previous?.status === "complete";
    const state: ArtifactSectionState = {
      artifactId: structure.id,
      sectionId: section.id,
      status: keep ? "complete" : "queued",
      content: keep ? previous.content : "",
    };
    sectionStates.set(section.id, state);
    writeSection(writer, state);
  }

  const figureStates = new Map<string, ArtifactFigureState>();
  for (const figure of structure.figures) {
    const previous = existingFigures.get(figure.id);
    const keep =
      figure.action === "keep" &&
      previous?.status === "complete" &&
      Boolean(previous.url);
    const state: ArtifactFigureState = {
      artifactId: structure.id,
      figureId: figure.id,
      status: keep ? "complete" : "queued",
      ...(keep
        ? { url: previous.url, mediaType: previous.mediaType }
        : undefined),
    };
    figureStates.set(figure.id, state);
    writeFigure(writer, state);
  }

  const spotlightSectionId = structure.sections.find(
    (section) => sectionStates.get(section.id)?.status !== "complete",
  )?.id;
  let completedSections = countComplete(sectionStates);
  let completedFigures = countComplete(figureStates);
  let failed = false;

  const updateProgress = (message: string) => {
    writeStatus(writer, {
      artifactId: structure.id,
      phase: "drafting",
      completedSections,
      totalSections: structure.sections.length,
      completedFigures,
      totalFigures: structure.figures.length,
      message,
    });
  };

  updateProgress("Structure ready; populating sections and figures");

  const sectionTasks = structure.sections
    .filter((section) => sectionStates.get(section.id)?.status !== "complete")
    .map(
      (section) => async () => {
        try {
          await streamSection({
            latestRequest,
            previous: existingSections.get(section.id),
            section,
            signal,
            streamDeltas: section.id === spotlightSectionId,
            structure,
            writer,
          });
          completedSections += 1;
          updateProgress(`Finished “${section.heading}”`);
        } catch (error) {
          failed = true;
          writeSection(writer, {
            artifactId: structure.id,
            sectionId: section.id,
            status: "error",
            content: "",
            error: publicError(error, "This section could not be written."),
          });
        }
      },
    );

  const figureTasks = structure.figures
    .filter((figure) => figureStates.get(figure.id)?.status !== "complete")
    .map(
      (figure) => async () => {
        try {
          await generateFigure(figure, structure.id, signal, writer);
          completedFigures += 1;
          updateProgress(`Rendered figure ${figure.id.toUpperCase()}`);
        } catch (error) {
          failed = true;
          writeFigure(writer, {
            artifactId: structure.id,
            figureId: figure.id,
            status: "error",
            error: publicError(error, "This figure could not be generated."),
          });
        }
      },
    );

  await Promise.all([
    runWithConcurrency(sectionTasks, SECTION_CONCURRENCY),
    runWithConcurrency(figureTasks, 2),
  ]);

  writeStatus(writer, {
    artifactId: structure.id,
    phase: failed ? "error" : "complete",
    completedSections,
    totalSections: structure.sections.length,
    completedFigures,
    totalFigures: structure.figures.length,
    message: failed
      ? "The artifact finished with one or more generation errors"
      : "Artifact complete",
  });
}

function plannerSystemPrompt(existingArtifact?: Artifact): string {
  if (!existingArtifact) {
    return `${PLANNER_SYSTEM_PROMPT}\n\nThis is a new artifact. Mark every section as "write" and every figure as "generate".`;
  }

  return `${PLANNER_SYSTEM_PROMPT}

The current artifact is included below. Revise it in place in response to the user's
latest instruction. Keep unaffected content and figures. It is valid to restructure
the document when the instruction requires it.

CURRENT ARTIFACT:
${JSON.stringify(artifactForModel(existingArtifact))}`;
}

function artifactForModel(artifact: Artifact) {
  return {
    id: artifact.id,
    version: artifact.version,
    kicker: artifact.kicker,
    title: artifact.title,
    deck: artifact.deck,
    readingTime: artifact.readingTime,
    sections: artifact.sections.map((plan) => ({
      ...plan,
      content:
        artifact.sectionStates.find((state) => state.sectionId === plan.id)
          ?.content ?? "",
    })),
    figures: artifact.figures.map((plan) => ({
      ...plan,
      generated: artifact.figureStates.some(
        (state) => state.figureId === plan.id && state.status === "complete",
      ),
    })),
  };
}

function createStructure(
  plan: ArtifactPlanOutput,
  existingArtifact?: Artifact,
): ArtifactStructure {
  const sectionIds = new Set(plan.sections.map((section) => section.id));
  const figures = plan.figures.filter((figure) =>
    sectionIds.has(figure.sectionId),
  );
  const figureIds = new Set(figures.map((figure) => figure.id));
  const sections = plan.sections.map((section) => ({
    ...section,
    figureIds: figures
      .filter(
        (figure) =>
          figure.sectionId === section.id && figureIds.has(figure.id),
      )
      .map((figure) => figure.id),
  }));

  return {
    ...plan,
    id: existingArtifact?.id ?? crypto.randomUUID(),
    version: (existingArtifact?.version ?? 0) + 1,
    sections,
    figures,
  };
}

async function streamSection({
  latestRequest,
  previous,
  section,
  signal,
  streamDeltas,
  structure,
  writer,
}: {
  latestRequest: string;
  previous?: ArtifactSectionState;
  section: ArtifactSectionPlan;
  signal: AbortSignal;
  streamDeltas: boolean;
  structure: ArtifactStructure;
  writer: UIMessageStreamWriter<FieldGuideMessage>;
}) {
  let content = "";
  let pendingDelta = "";
  if (streamDeltas) {
    writeSection(writer, {
      artifactId: structure.id,
      sectionId: section.id,
      status: "streaming",
      content,
    });
  }

  const outline = structure.sections.map(({ eyebrow, heading, purpose }) => ({
    eyebrow,
    heading,
    purpose,
  }));
  const result = streamText({
    abortSignal: signal,
    model: WRITING_MODEL,
    prompt: `USER REQUEST:
${latestRequest || "Create the artifact described by the supplied material."}

ARTIFACT:
Title: ${structure.title}
Deck: ${structure.deck}
Complete outline: ${JSON.stringify(outline)}

SECTION TO WRITE:
${JSON.stringify({
  eyebrow: section.eyebrow,
  heading: section.heading,
  kind: section.kind,
  purpose: section.purpose,
  targetParagraphs: section.targetParagraphs,
})}

${previous?.content ? `PREVIOUS VERSION TO REVISE:\n${previous.content}` : ""}`,
    providerOptions: {
      openai: {
        reasoningEffort: "medium",
      },
    },
    system: SECTION_SYSTEM_PROMPT,
  });

  for await (const delta of result.textStream) {
    content += delta;
    if (!streamDeltas) continue;

    pendingDelta += delta;
    if (pendingDelta.length >= 48 || pendingDelta.includes("\n\n")) {
      writeSectionDelta(writer, {
        artifactId: structure.id,
        sectionId: section.id,
        delta: pendingDelta,
      });
      pendingDelta = "";
    }
  }

  if (pendingDelta.length > 0) {
    writeSectionDelta(writer, {
      artifactId: structure.id,
      sectionId: section.id,
      delta: pendingDelta,
    });
  }

  writeSection(writer, {
    artifactId: structure.id,
    sectionId: section.id,
    status: "complete",
    content: content.trim(),
  });
}

async function generateFigure(
  figure: ArtifactFigurePlan,
  artifactId: string,
  signal: AbortSignal,
  writer: UIMessageStreamWriter<FieldGuideMessage>,
) {
  writeFigure(writer, {
    artifactId,
    figureId: figure.id,
    status: "generating",
  });

  const aspectRatio =
    figure.aspectRatio === "landscape"
      ? ("3:2" as const)
      : figure.aspectRatio === "portrait"
        ? ("2:3" as const)
        : ("1:1" as const);
  const result = await generateImage({
    abortSignal: signal,
    aspectRatio,
    model: google.image("gemini-3.1-flash-image"),
    prompt: `${IMAGE_STYLE}\n\nSubject and composition:\n${figure.prompt}`,
  });

  writeFigure(writer, {
    artifactId,
    figureId: figure.id,
    status: "complete",
    mediaType: result.image.mediaType,
    url: `data:${result.image.mediaType};base64,${result.image.base64}`,
  });
}

function writeSection(
  writer: UIMessageStreamWriter<FieldGuideMessage>,
  data: ArtifactSectionState,
) {
  writer.write({
    type: "data-artifactSection",
    id: `section:${data.artifactId}:${data.sectionId}`,
    data,
  });
}

function writeSectionDelta(
  writer: UIMessageStreamWriter<FieldGuideMessage>,
  data: ArtifactSectionDelta,
) {
  writer.write({
    type: "data-artifactSectionDelta",
    data,
    transient: true,
  });
}

function writeFigure(
  writer: UIMessageStreamWriter<FieldGuideMessage>,
  data: ArtifactFigureState,
) {
  writer.write({
    type: "data-artifactFigure",
    id: `figure:${data.artifactId}:${data.figureId}`,
    data,
  });
}

function writeStatus(
  writer: UIMessageStreamWriter<FieldGuideMessage>,
  data: ArtifactGenerationStatus,
) {
  writer.write({
    type: "data-artifactStatus",
    id: `status:${data.artifactId ?? "pending"}`,
    data,
  });
}

function countComplete(
  states: Map<string, ArtifactSectionState | ArtifactFigureState>,
) {
  let count = 0;
  for (const state of states.values()) {
    if (state.status === "complete") count += 1;
  }
  return count;
}

async function runWithConcurrency(
  tasks: Array<() => Promise<void>>,
  limit: number,
) {
  let nextTask = 0;
  const worker = async () => {
    while (nextTask < tasks.length) {
      const task = tasks[nextTask];
      nextTask += 1;
      await task?.();
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, () => worker()),
  );
}

function publicError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.name === "AbortError") {
    return "Generation was cancelled.";
  }
  console.error(fallback, error);
  return fallback;
}
