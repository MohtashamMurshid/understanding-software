"use client";

import type { EveMessage } from "eve/react";
import {
  ArrowUpIcon,
  BotIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FilePenLineIcon,
  ImageIcon,
  XIcon,
} from "lucide-react";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import styles from "./artifact-studio.module.css";
import type { StudioModel } from "./studio-model";

const SUGGESTED_PROMPTS = [
  "How does a database index work?",
  "What happens when I type a URL?",
  "Explain a compiler from first principles.",
];

export function AgentStrip({ busy }: { readonly busy: boolean }) {
  return (
    <div className={styles.agentStrip}>
      <span className={styles.agentStack}>
        <span>O</span>
        <span>W</span>
        <span>I</span>
      </span>
      <span>Orchestrator · Writer · Image</span>
      <span className={busy ? styles.statusBusy : styles.statusReady} />
    </div>
  );
}

export function Conversation({ model }: { readonly model: StudioModel }) {
  if (model.messages.length === 0) {
    return <Welcome onPrompt={model.onPrompt} />;
  }
  return <ActivityFeed busy={model.isBusy} messages={model.messages} />;
}

export function Composer({ model }: { readonly model: StudioModel }) {
  return (
    <PromptInput className={styles.prompt} onSubmit={model.onSubmit}>
      <PromptInputTextarea
        className={styles.promptTextarea}
        placeholder="Describe the chapter you want…"
      />
      <div className={styles.promptFooter}>
        <span>⌘ ↵ to send</span>
        <PromptInputSubmit
          className={styles.submit}
          onStop={model.onCancel}
          status={model.status}
        >
          <ArrowUpIcon />
        </PromptInputSubmit>
      </div>
    </PromptInput>
  );
}

export function ErrorNotice({ message }: { readonly message: string | undefined }) {
  if (!message) return null;
  return (
    <div className={styles.error}>
      <XIcon />
      <span>{message}</span>
    </div>
  );
}

export function DocumentActions({ model }: { readonly model: StudioModel }) {
  return (
    <div className={styles.docActions}>
      <button onClick={model.onCopy} type="button">
        {model.copied ? <CheckIcon /> : <CopyIcon />}
        <span>{model.copied ? "Copied" : "Copy"}</span>
      </button>
      <button onClick={model.onDownload} type="button">
        <DownloadIcon />
        <span>Export .md</span>
      </button>
    </div>
  );
}

export function Breadcrumb({ model }: { readonly model: StudioModel }) {
  return (
    <div className={styles.breadcrumb}>
      <span className={styles.breadcrumbPath}>
        {model.chapterLabel} / {model.artifact.title}
      </span>
    </div>
  );
}

function Welcome({ onPrompt }: { readonly onPrompt: (prompt: string) => void }) {
  return (
    <div className={styles.welcome}>
      <p className={styles.overline}>CREATE AN ILLUSTRATED CHAPTER</p>
      <h1>Turn a question into a document.</h1>
      <p>
        A writer develops the explanation while a GPT Image 2 agent creates the
        figures. The orchestrator assembles both here.
      </p>
      <div className={styles.suggestions}>
        {SUGGESTED_PROMPTS.map((prompt) => (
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
              <AgentStep key={part.toolCallId} name={part.toolName} state={part.state} />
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
  const step = describeStep(name, state === "output-available");
  const Icon = step.icon;

  return (
    <div className={styles.agentStep}>
      <span className={styles.stepIcon}>
        {step.complete ? <CheckIcon /> : <Icon />}
      </span>
      <span>
        <strong>{step.title}</strong>
        <small>{step.description}</small>
      </span>
      <span className={step.complete ? styles.donePill : styles.livePill}>
        {step.complete ? "DONE" : "LIVE"}
      </span>
    </div>
  );
}

function describeStep(
  name: string,
  complete: boolean,
): {
  complete: boolean;
  description: string;
  icon: typeof BotIcon;
  title: string;
} {
  if (name === "document_writer") {
    return {
      complete,
      description: complete
        ? "Chapter draft and figure briefs complete"
        : "Structuring and writing the chapter",
      icon: FilePenLineIcon,
      title: "Writer",
    };
  }
  if (name === "image_creator") {
    return {
      complete,
      description: complete
        ? "Editorial figure rendered"
        : "Art-directing and rendering a figure",
      icon: ImageIcon,
      title: "GPT Image 2 agent",
    };
  }
  return {
    complete,
    description: complete ? "Task complete" : "Working",
    icon: BotIcon,
    title: name.replaceAll("_", " "),
  };
}
