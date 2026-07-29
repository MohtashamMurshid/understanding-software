import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  openai,
  type OpenAIImageModelGenerationOptions,
} from "@ai-sdk/openai";
import { generateImage } from "ai";
import { defineTool } from "eve/tools";
import { z } from "zod";

const inputSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(20),
  aspectRatio: z.enum(["landscape", "square", "portrait"]),
});

export default defineTool({
  description:
    "Generate one final editorial illustration with GPT Image 2 and return its local prototype asset URL.",
  inputSchema,
  async execute({ aspectRatio, id, prompt }, ctx) {
    const size =
      aspectRatio === "landscape"
        ? ("1536x1024" as const)
        : aspectRatio === "portrait"
          ? ("1024x1536" as const)
          : ("1024x1024" as const);

    const result = await generateImage({
      abortSignal: ctx.abortSignal,
      model: openai.image("gpt-image-2"),
      prompt,
      size,
      providerOptions: {
        openai: {
          background: "opaque",
          outputCompression: 82,
          outputFormat: "webp",
          quality: "medium",
        } satisfies OpenAIImageModelGenerationOptions,
      },
    });

    const filename = `${randomUUID()}.webp`;
    const outputDirectory = join(process.cwd(), "public", "generated");
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(join(outputDirectory, filename), result.image.uint8Array);

    return {
      id,
      mediaType: result.image.mediaType,
      prompt,
      url: `/generated/${filename}`,
    };
  },
});
