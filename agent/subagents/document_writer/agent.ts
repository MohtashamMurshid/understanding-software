import { openai } from "@ai-sdk/openai";
import { defineAgent } from "eve";
import { documentDraftSchema } from "@/lib/artifact-schema";

export default defineAgent({
  description:
    "Write a structured, deeply readable software explainer and prepare one or two useful illustration briefs.",
  model: openai("gpt-5.6-terra"),
  reasoning: "high",
  outputSchema: documentDraftSchema,
});
