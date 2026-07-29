"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import type { Artifact } from "@/lib/artifact-schema";
import {
  artifactFromMessages,
  isArtifactComplete,
  type FieldGuideMessage,
} from "@/lib/field-guide-message";
import { DEMO_ARTIFACT } from "./article-artifact";
import type { StudioModel } from "./studio-model";
import { StudioShell } from "./studio-shell";

export function AgentChat() {
  const [transport] = useState(
    () => new DefaultChatTransport<FieldGuideMessage>({ api: "/api/chat" }),
  );
  const {
    clearError,
    error,
    messages,
    sendMessage,
    setMessages,
    status,
    stop,
  } = useChat<FieldGuideMessage>({ transport });
  const [copied, setCopied] = useState(false);

  const isBusy = status === "submitted" || status === "streaming";
  const artifact = artifactFromMessages(messages) ?? DEMO_ARTIFACT;
  const hasGeneratedArtifact = artifact !== DEMO_ARTIFACT;
  const canExport = hasGeneratedArtifact && isArtifactComplete(artifact);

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
    if (!canExport) return;
    await navigator.clipboard.writeText(artifactToMarkdown(artifact));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const downloadArtifact = () => {
    if (!canExport) return;
    const blob = new Blob([artifactToMarkdown(artifact)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slugify(artifact.title)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    if (isBusy) void stop();
    clearError();
    setMessages([]);
  };

  const model: StudioModel = {
    artifact,
    canExport,
    chapterLabel: hasGeneratedArtifact
      ? artifact.generation.phase === "complete"
        ? "GENERATED ARTIFACT"
        : "BUILDING ARTIFACT"
      : "FIELD GUIDE / PROTOTYPE",
    copied,
    errorMessage: error?.message,
    isBusy,
    messages,
    onCancel: () => void stop(),
    onCopy: () => void copyArtifact(),
    onDownload: downloadArtifact,
    onPrompt: (prompt) => void sendPrompt(prompt),
    onReset: reset,
    onSubmit: (message) => void handleSubmit(message),
    status,
  };

  return <StudioShell model={model} />;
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
