"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type DataUIPart } from "ai";
import { useCallback, useMemo, useState } from "react";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import type { Artifact } from "@/lib/artifact-schema";
import {
  artifactFromMessages,
  type FieldGuideData,
  isArtifactComplete,
  type FieldGuideMessage,
} from "@/lib/field-guide-message";
import type { StudioModel } from "./studio-model";
import { StudioShell } from "./studio-shell";

export function AgentChat() {
  const [liveSection, setLiveSection] = useState<LiveSection | null>(null);
  const [transport] = useState(
    () => new DefaultChatTransport<FieldGuideMessage>({ api: "/api/chat" }),
  );
  const handleData = useCallback((part: DataUIPart<FieldGuideData>) => {
    if (part.type === "data-artifactStructure") {
      setLiveSection(null);
      return;
    }
    if (part.type !== "data-artifactSectionDelta") return;

    setLiveSection((current) => {
      const { artifactId, delta, sectionId } = part.data;
      if (
        current?.artifactId === artifactId &&
        current.sectionId === sectionId
      ) {
        return { ...current, content: current.content + delta };
      }
      return { artifactId, sectionId, content: delta };
    });
  }, []);
  const {
    clearError,
    error,
    messages,
    sendMessage,
    setMessages,
    status,
    stop,
  } = useChat<FieldGuideMessage>({
    onData: handleData,
    throttle: 50,
    transport,
  });
  const [copied, setCopied] = useState(false);

  const isBusy = status === "submitted" || status === "streaming";
  const artifact = useMemo(
    () => withLiveSection(artifactFromMessages(messages), liveSection),
    [liveSection, messages],
  );
  const canExport = artifact !== null && isArtifactComplete(artifact);

  const sendPrompt = async (text: string) => {
    if (text.trim().length === 0 || isBusy) return;
    await sendMessage({ text });
  };

  const handleSubmit = async (message: PromptInputMessage) => {
    const text = message.text.trim();
    if ((text.length === 0 && message.files.length === 0) || isBusy) return;

    if (text.length > 0) {
      await sendMessage({ files: message.files, text });
      return;
    }
    await sendMessage({ files: message.files });
  };

  const copyArtifact = async () => {
    if (!artifact || !canExport) return;
    await navigator.clipboard.writeText(artifactToMarkdown(artifact));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const downloadArtifact = () => {
    if (!artifact || !canExport) return;
    const blob = new Blob([artifactToMarkdown(artifact)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slugify(artifact.title)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const downloadArtifactDocx = async () => {
    if (!artifact || !canExport) return;
    const filename = `${slugify(artifact.title)}.docx`;
    const response = await fetch("/api/export/docx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename,
        markdown: artifactToMarkdown(artifact),
      }),
    });
    if (!response.ok) {
      throw new Error("Failed to export DOCX.");
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    if (isBusy) void stop();
    clearError();
    setLiveSection(null);
    setMessages([]);
  };

  const model: StudioModel = {
    artifact,
    canExport,
    chapterLabel: chapterLabelFor(artifact, isBusy),
    copied,
    errorMessage: error?.message,
    isBusy,
    messages,
    onCancel: () => void stop(),
    onCopy: () => void copyArtifact(),
    onDownload: downloadArtifact,
    onDownloadDocx: () => void downloadArtifactDocx(),
    onPrompt: (prompt) => void sendPrompt(prompt),
    onReset: reset,
    onSubmit: (message) => void handleSubmit(message),
    status,
  };

  return <StudioShell model={model} />;
}

type LiveSection = {
  readonly artifactId: string;
  readonly sectionId: string;
  readonly content: string;
};

function withLiveSection(
  artifact: Artifact | undefined,
  liveSection: LiveSection | null,
): Artifact | null {
  if (!artifact || !liveSection || artifact.id !== liveSection.artifactId) {
    return artifact ?? null;
  }

  return {
    ...artifact,
    sectionStates: artifact.sectionStates.map((state) =>
      state.sectionId === liveSection.sectionId && state.status === "streaming"
        ? {
            ...state,
            status: "streaming",
            content: liveSection.content,
          }
        : state,
    ),
  };
}

function chapterLabelFor(
  artifact: Artifact | null,
  isBusy: boolean,
): string {
  if (!artifact) {
    return isBusy ? "COMPOSING CHAPTER" : "NEW CHAPTER";
  }
  if (artifact.generation.phase === "complete") return "GENERATED ARTIFACT";
  if (artifact.generation.phase === "error") return "NEEDS ATTENTION";
  return "BUILDING ARTIFACT";
}

function artifactToMarkdown(artifact: Artifact): string {
  const sectionStates = new Map(
    artifact.sectionStates.map((state) => [state.sectionId, state]),
  );
  const figureStates = new Map(
    artifact.figureStates.map((state) => [state.figureId, state]),
  );
  const sections = artifact.sections
    .map((section) => {
      const content = sectionStates.get(section.id)?.content ?? "";
      const figures = section.figureIds.flatMap((figureId) => {
        const plan = artifact.figures.find((figure) => figure.id === figureId);
        const state = figureStates.get(figureId);
        if (!plan || !state?.url) return [];
        return [`![${plan.alt}](${state.url})\n\n*${plan.caption}*`];
      });
      return [
        `## ${section.eyebrow} — ${section.heading}`,
        content,
        ...figures,
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .join("\n\n");

  return `# ${artifact.title}\n\n_${artifact.deck}_\n\n${sections}\n`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
