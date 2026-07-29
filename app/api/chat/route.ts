import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
} from "ai";
import { streamArtifactWorkflow } from "@/lib/field-guide-ai";
import {
  artifactFromMessages,
  type FieldGuideMessage,
} from "@/lib/field-guide-message";

export const maxDuration = 300;

export async function POST(request: Request) {
  const body = (await request.json()) as { messages?: FieldGuideMessage[] };
  if (!Array.isArray(body.messages)) {
    return Response.json({ error: "A messages array is required." }, { status: 400 });
  }

  const latestUserMessage = body.messages.findLast(
    (message) => message.role === "user",
  );
  if (!latestUserMessage) {
    return Response.json({ error: "A user message is required." }, { status: 400 });
  }

  const existingArtifact = artifactFromMessages(body.messages);
  const plannerMessages = await convertToModelMessages([latestUserMessage]);
  const latestRequest = latestUserMessage.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n")
    .trim();

  const stream = createUIMessageStream<FieldGuideMessage>({
    originalMessages: body.messages,
    execute: async ({ writer }) => {
      await streamArtifactWorkflow({
        existingArtifact,
        latestRequest,
        plannerMessages,
        signal: request.signal,
        writer,
      });
    },
    onError: (error) => {
      console.error("Artifact generation failed", error);
      return "The artifact could not be generated. Check the model credentials and try again.";
    },
  });

  return createUIMessageStreamResponse({ stream });
}
