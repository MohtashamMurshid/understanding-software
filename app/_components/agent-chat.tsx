"use client";

import type { UserContent } from "ai";
import { Client, type HandleMessageStreamEvent } from "eve/client";
import type { EveMessage } from "eve/react";
import { useEveAgent } from "eve/react";
import { useCallback, useRef, useState } from "react";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import { artifactSchema, type Artifact } from "@/lib/artifact-schema";
import { DEMO_ARTIFACT } from "./article-artifact";
import type { StudioModel } from "./studio-model";
import { StudioShell } from "./studio-shell";

type Cancellation = {
  requested: boolean;
  sentTurnId?: string;
  turnId?: string;
};

export function AgentChat() {
  const [session] = useState(() =>
    new Client({ host: "", preserveCompletedSessions: true }).session(),
  );
  const cancellationRef = useRef<Cancellation>({ requested: false });
  const [copied, setCopied] = useState(false);
  const agent = useEveAgent({
    session,
    onEvent: useCallback((event: HandleMessageStreamEvent) => {
      if (event.type === "turn.started") {
        cancellationRef.current.turnId = event.data.turnId;
        if (cancellationRef.current.requested) {
          void session.cancel({ turnId: event.data.turnId });
        }
      }
    }, [session]),
  });

  const isBusy = agent.status === "submitted" || agent.status === "streaming";
  const artifact = findLatestArtifact(agent.data.messages) ?? DEMO_ARTIFACT;
  const hasGeneratedArtifact = artifact !== DEMO_ARTIFACT;

  const sendPrompt = async (message: string | UserContent) => {
    cancellationRef.current = { requested: false };
    await agent.send({ message, outputSchema: artifactSchema });
  };

  const handleSubmit = async (message: PromptInputMessage) => {
    const text = message.text.trim();
    if ((text.length === 0 && message.files.length === 0) || isBusy) return;

    if (message.files.length === 0) {
      await sendPrompt(text);
      return;
    }

    const parts: UserContent = [];
    if (text.length > 0) parts.push({ text, type: "text" });
    for (const file of message.files) {
      parts.push({
        data: file.url,
        filename: file.filename,
        mediaType: file.mediaType,
        type: "file",
      });
    }
    await sendPrompt(parts);
  };

  const requestCancellation = () => {
    if (!isBusy) return;
    cancellationRef.current.requested = true;
    const turnId = cancellationRef.current.turnId;
    if (turnId) void session.cancel({ turnId });
  };

  const copyArtifact = async () => {
    await navigator.clipboard.writeText(artifactToMarkdown(artifact));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const downloadArtifact = () => {
    const blob = new Blob([artifactToMarkdown(artifact)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slugify(artifact.title)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const model: StudioModel = {
    artifact,
    chapterLabel: hasGeneratedArtifact ? "GENERATED CHAPTER" : "FIELD GUIDE / PROTOTYPE",
    copied,
    errorMessage: agent.error?.message,
    events: agent.events,
    isBusy,
    messages: agent.data.messages,
    onCancel: requestCancellation,
    onCopy: () => void copyArtifact(),
    onDownload: downloadArtifact,
    onInputResponses: async (inputResponses) => {
      cancellationRef.current = { requested: false };
      await agent.send({ inputResponses });
    },
    onPrompt: (prompt) => void sendPrompt(prompt),
    onReset: () => void agent.reset(),
    onSubmit: (message) => void handleSubmit(message),
    status: agent.status,
  };

  return <StudioShell model={model} />;
}

function findLatestArtifact(messages: readonly EveMessage[]): Artifact | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const result = messages[index]?.metadata?.result;
    const parsed = artifactSchema.safeParse(result);
    if (parsed.success) return parsed.data;
  }
  return undefined;
}

function artifactToMarkdown(artifact: Artifact): string {
  const figures = new Map(artifact.figures.map((figure) => [figure.id, figure]));
  const sections = artifact.sections
    .map((section) => {
      const figure = section.figureId ? figures.get(section.figureId) : undefined;
      return [
        `## ${section.number} — ${section.heading}`,
        ...section.paragraphs,
        section.pullQuote ? `> ${section.pullQuote}` : "",
        figure ? `![${figure.alt}](${figure.url})\n\n*${figure.caption}*` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .join("\n\n");

  return `# ${artifact.title}\n\n_${artifact.deck}_\n\n${artifact.lede.join("\n\n")}\n\n${sections}\n`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
