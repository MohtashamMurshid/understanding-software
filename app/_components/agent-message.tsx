"use client";

import type { FileUIPart } from "ai";
import { ExternalLinkIcon, FileIcon, ImageIcon } from "lucide-react";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import type { FieldGuideMessage } from "@/lib/field-guide-message";

export function AgentMessage({
  isStreaming,
  message,
}: {
  readonly isStreaming: boolean;
  readonly message: FieldGuideMessage;
}) {
  return (
    <Message from={message.role}>
      <MessageContent>
        {message.parts.map((part, index) => {
          switch (part.type) {
            case "step-start":
              return null;
            case "text":
              return (
                <MessageResponse
                  caret="block"
                  isAnimating={isStreaming && part.state === "streaming"}
                  key={`text:${index}`}
                >
                  {part.text}
                </MessageResponse>
              );
            case "reasoning":
              return (
                <Reasoning
                  defaultOpen
                  isStreaming={part.state === "streaming"}
                  key={`reasoning:${index}`}
                >
                  <ReasoningTrigger />
                  <ReasoningContent>{part.text}</ReasoningContent>
                </Reasoning>
              );
            case "file":
              return <AttachmentPart key={`file:${part.url}`} part={part} />;
            case "tool-createIllustratedChapter":
              return (
                <Tool
                  defaultOpen={part.state === "output-error"}
                  key={part.toolCallId}
                >
                  <ToolHeader
                    state={part.state}
                    title="Create illustrated chapter"
                    type={part.type}
                  />
                  <ToolContent>
                    <ToolInput input={summarizeToolInput(part.input)} />
                    <ToolOutput
                      errorText={part.errorText}
                      output={
                        part.state === "output-available"
                          ? "Chapter and illustrations ready."
                          : undefined
                      }
                    />
                  </ToolContent>
                </Tool>
              );
            default:
              return null;
          }
        })}
      </MessageContent>
    </Message>
  );
}

function summarizeToolInput(input: unknown) {
  if (!input || typeof input !== "object") return input;
  const draft = input as {
    article?: { title?: string; sections?: unknown[] };
    imageBriefs?: unknown[];
  };
  return {
    figures: draft.imageBriefs?.length,
    sections: draft.article?.sections?.length,
    title: draft.article?.title,
  };
}

function AttachmentPart({ part }: { readonly part: FileUIPart }) {
  const label = part.filename ?? "Attachment";
  const isImage = part.mediaType.startsWith("image/");
  const Icon = isImage ? ImageIcon : FileIcon;
  return (
    <a
      className="flex max-w-sm items-center gap-3 rounded-md border bg-background/60 p-2 text-sm"
      href={part.url}
      rel="noreferrer"
      target="_blank"
    >
      {isImage ? (
        <img alt={label} className="size-12 shrink-0 rounded-sm object-cover" src={part.url} />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="block truncate text-muted-foreground">{part.mediaType}</span>
      </span>
      <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" />
    </a>
  );
}
