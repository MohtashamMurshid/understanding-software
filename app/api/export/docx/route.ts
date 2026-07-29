import { convertMarkdownToArrayBuffer } from "@mohtasham/md-to-docx";

export const maxDuration = 60;

type ExportBody = {
  markdown?: unknown;
  filename?: unknown;
};

export async function POST(request: Request) {
  const body = (await request.json()) as ExportBody;
  if (typeof body.markdown !== "string" || body.markdown.trim().length === 0) {
    return Response.json(
      { error: "A markdown string is required." },
      { status: 400 },
    );
  }

  const filename =
    typeof body.filename === "string" && body.filename.trim().length > 0
      ? sanitizeFilename(body.filename)
      : "document.docx";

  try {
    const buffer = await convertMarkdownToArrayBuffer(body.markdown, {
      documentType: "document",
      imageHandling: {
        dataUrls: { enabled: true },
        maxImageBytes: 10_485_760,
      },
    });

    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("DOCX export failed:", error);
    return Response.json(
      { error: "Failed to convert markdown to DOCX." },
      { status: 500 },
    );
  }
}

function sanitizeFilename(value: string): string {
  const cleaned = value
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.toLowerCase().endsWith(".docx")
    ? cleaned
    : `${cleaned || "document"}.docx`;
}
