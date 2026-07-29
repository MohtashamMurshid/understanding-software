import { openai } from "@ai-sdk/openai";
import { defineAgent } from "eve";
import { generatedFigureSchema } from "@/lib/artifact-schema";

export default defineAgent({
  description:
    "Turn one editorial figure brief into a finished Gemini Nano Banana 2 illustration with a usable asset URL.",
  model: openai("gpt-5.6-luna"),
  reasoning: "medium",
  outputSchema: generatedFigureSchema,
});
