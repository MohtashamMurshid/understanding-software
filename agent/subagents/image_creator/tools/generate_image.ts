import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { google } from "@ai-sdk/google";
import { generateImage } from "ai";
import { defineTool } from "eve/tools";
import { z } from "zod";

const inputSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(20),
  aspectRatio: z.enum(["landscape", "square", "portrait"]),
});

function extensionForMediaType(mediaType: string) {
  switch (mediaType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      throw new Error(`Unsupported generated image media type: ${mediaType}`);
  }
}

export default defineTool({
  description:
    "Generate one final editorial illustration with Gemini Nano Banana 2 and return its local prototype asset URL.",
  inputSchema,
  async execute({ aspectRatio, id, prompt }, ctx) {
    const outputAspectRatio =
      aspectRatio === "landscape"
        ? ("3:2" as const)
        : aspectRatio === "portrait"
          ? ("2:3" as const)
          : ("1:1" as const);

    const result = await generateImage({
      abortSignal: ctx.abortSignal,
      model: google.image("gemini-3.1-flash-image"),
      prompt,
      aspectRatio: outputAspectRatio,
    });

    const filename = `${randomUUID()}.${extensionForMediaType(result.image.mediaType)}`;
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
