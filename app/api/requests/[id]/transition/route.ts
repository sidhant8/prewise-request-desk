import { NextResponse } from "next/server";
import { z } from "zod";
import { failure } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { transitionRequest } from "@/lib/store";
import { transitionSchema } from "@/lib/workflow";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const id = z.uuid().parse((await context.params).id);
    const { status } = transitionSchema.parse(await request.json());
    return NextResponse.json({
      request: await transitionRequest(id, status, user),
    });
  } catch (error) {
    return failure(error);
  }
}
