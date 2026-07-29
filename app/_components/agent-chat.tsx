"use client";

import type { UserContent } from "ai";
import { Client, type HandleMessageStreamEvent } from "eve/client";
import type { EveMessage } from "eve/react";
import { useEveAgent } from "eve/react";
import {
  ArrowUpIcon,
  BotIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FilePenLineIcon,
  ImageIcon,
  PlusIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { artifactSchema, type Artifact } from "@/lib/artifact-schema";
import { ArticleArtifact, DEMO_ARTIFACT } from "./article-artifact";
import styles from "./artifact-studio.module.css";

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

  return (
    <main className={styles.studio}>
      <aside className={styles.sidebar}>
        <header className={styles.sidebarHeader}>
          <a className={styles.brand} href="/">
            <span className={styles.brandMark}>US</span>
            <span>Artifact studio</span>
          </a>
          <button
            aria-label="Start a new document"
            className={styles.iconButton}
            onClick={() => void agent.reset()}
            type="button"
          >
            <PlusIcon />
          </button>
        </header>

        <div className={styles.agentStrip}>
          <span className={styles.agentStack}>
            <span>O</span>
            <span>W</span>
            <span>I</span>
          </span>
          <span>Orchestrator · Writer · Image agent</span>
          <StatusLight busy={isBusy} />
        </div>

        <div className={styles.timeline}>
          {agent.data.messages.length === 0 ? (
            <Welcome onPrompt={(prompt) => void sendPrompt(prompt)} />
          ) : (
            <ActivityFeed busy={isBusy} messages={agent.data.messages} />
          )}
        </div>

        {agent.error ? (
          <div className={styles.error}>
            <XIcon />
            <span>{agent.error.message}</span>
          </div>
        ) : null}

        <div className={styles.composer}>
          <PromptInput className={styles.prompt} onSubmit={handleSubmit}>
            <PromptInputTextarea
              className={styles.promptTextarea}
              placeholder="Describe the chapter you want…"
            />
            <div className={styles.promptFooter}>
              <span>⌘ ↵ to send</span>
              <PromptInputSubmit
                className={styles.submit}
                onStop={requestCancellation}
                status={agent.status}
              >
                <ArrowUpIcon />
              </PromptInputSubmit>
            </div>
          </PromptInput>
        </div>
      </aside>

      <section className={styles.workspace}>
        <header className={styles.workspaceHeader}>
          <div>
            <span className={styles.documentDot} />
            <span>{hasGeneratedArtifact ? "Generated document" : "Live prototype"}</span>
          </div>
          <div className={styles.workspaceActions}>
            <button onClick={() => void copyArtifact()} type="button">
              {copied ? <CheckIcon /> : <CopyIcon />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <button onClick={downloadArtifact} type="button">
              <DownloadIcon />
              <span>Export .md</span>
            </button>
          </div>
        </header>
        <div className={styles.paperScroll}>
          <ArticleArtifact artifact={artifact} />
        </div>
      </section>
    </main>
  );
}

function Welcome({ onPrompt }: { readonly onPrompt: (prompt: string) => void }) {
  const prompts = [
    "How does a database index work?",
    "What happens when I type a URL?",
    "Explain a compiler from first principles.",
  ];

  return (
    <div className={styles.welcome}>
      <div className={styles.welcomeIcon}>
        <SparklesIcon />
      </div>
      <p className={styles.overline}>CREATE AN ILLUSTRATED CHAPTER</p>
      <h1>Turn a question into a document.</h1>
      <p>
        A writer develops the explanation while a GPT Image 2 agent creates the
        figures. The orchestrator assembles both here.
      </p>
      <div className={styles.suggestions}>
        {prompts.map((prompt) => (
          <button key={prompt} onClick={() => onPrompt(prompt)} type="button">
            {prompt}
            <ArrowUpIcon />
          </button>
        ))}
      </div>
    </div>
  );
}

function ActivityFeed({
  busy,
  messages,
}: {
  readonly busy: boolean;
  readonly messages: readonly EveMessage[];
}) {
  return (
    <div className={styles.activity}>
      {messages.map((message) => {
        if (message.role === "user") {
          const text = message.parts
            .filter((part) => part.type === "text")
            .map((part) => part.text)
            .join("\n");
          return (
            <div className={styles.userMessage} key={message.id}>
              <span>You</span>
              <p>{text || "Attached reference material"}</p>
            </div>
          );
        }

        const textParts = message.parts.filter((part) => part.type === "text");
        const toolParts = message.parts.filter((part) => part.type === "dynamic-tool");
        return (
          <div className={styles.agentActivity} key={message.id}>
            {textParts.map((part, index) => (
              <p className={styles.orchestratorNote} key={`${message.id}:text:${index}`}>
                {part.text}
              </p>
            ))}
            {toolParts.map((part) => (
              <AgentStep
                key={part.toolCallId}
                name={part.toolName}
                state={part.state}
              />
            ))}
            {message.metadata?.result ? (
              <div className={`${styles.agentStep} ${styles.completeStep}`}>
                <span className={styles.stepIcon}>
                  <CheckIcon />
                </span>
                <span>
                  <strong>Artifact assembled</strong>
                  <small>Document ready in the canvas</small>
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
      {busy ? (
        <div className={styles.working}>
          <span />
          <span />
          <span />
          <p>The studio is working…</p>
        </div>
      ) : null}
    </div>
  );
}

function AgentStep({
  name,
  state,
}: {
  readonly name: string;
  readonly state: string;
}) {
  const isWriter = name === "document_writer";
  const isImage = name === "image_creator";
  const isComplete = state === "output-available";
  const Icon = isWriter ? FilePenLineIcon : isImage ? ImageIcon : BotIcon;
  const title = isWriter
    ? "Writer"
    : isImage
      ? "GPT Image 2 agent"
      : name.replaceAll("_", " ");
  const description = isWriter
    ? isComplete
      ? "Chapter draft and figure briefs complete"
      : "Structuring and writing the chapter"
    : isImage
      ? isComplete
        ? "Editorial figure rendered"
        : "Art-directing and rendering a figure"
      : isComplete
        ? "Task complete"
        : "Working";

  return (
    <div className={styles.agentStep}>
      <span className={styles.stepIcon}>
        {isComplete ? <CheckIcon /> : <Icon />}
      </span>
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <span className={isComplete ? styles.donePill : styles.livePill}>
        {isComplete ? "DONE" : "LIVE"}
      </span>
    </div>
  );
}

function StatusLight({ busy }: { readonly busy: boolean }) {
  return <span className={busy ? styles.statusBusy : styles.statusReady} />;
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
