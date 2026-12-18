import { NextResponse } from "next/server";
import { failure } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { createRequest, listRequests } from "@/lib/store";
import { createSchema } from "@/lib/workflow";
export async function GET() {
  try {
    return NextResponse.json({
      requests: await listRequests(await requireUser()),
    });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = createSchema.parse(await request.json());
    return NextResponse.json(
      { request: await createRequest(input, user) },
      { status: 201 },
    );
  } catch (error) {
    return failure(error);
  }
}
