import { NextResponse } from "next/server";
import { failure } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { ApiError, createSchema, extractionSchema } from "@/lib/workflow";
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "Creator")
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only creators can extract requests.",
      );
    const { text } = extractionSchema.parse(await request.json());
    if (!process.env.OPENAI_API_KEY)
      throw new ApiError(
        503,
        "AI_UNAVAILABLE",
        "AI extraction needs an OpenAI API key. You can still create a request manually.",
      );
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(25000),
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        max_completion_tokens: 1000,
        messages: [
          {
            role: "system",
            content:
              "Extract a concise title and clear description from the user’s request. Preserve facts, do not invent details. Title maximum 120 characters, description maximum 3000 characters.",
          },
          { role: "user", content: text },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "request",
            strict: true,
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
              },
              required: ["title", "description"],
              additionalProperties: false,
            },
          },
        },
      }),
    });
    if (response.status === 429)
      throw new ApiError(
        503,
        "AI_QUOTA_UNAVAILABLE",
        "The AI service has reached its quota. Try again later or enter the fields manually.",
      );
    if (!response.ok)
      throw new ApiError(
        502,
        "AI_ERROR",
        "AI extraction failed. Try again or enter the fields manually.",
      );
    const result = await response.json();
    try {
      return NextResponse.json({
        extraction: createSchema.parse(
          JSON.parse(result.choices[0].message.content),
        ),
      });
    } catch {
      throw new ApiError(
        502,
        "AI_INVALID_OUTPUT",
        "AI returned invalid fields. Please try again.",
      );
    }
  } catch (error) {
    return failure(error);
  }
}
