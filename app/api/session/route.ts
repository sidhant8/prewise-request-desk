import { NextResponse } from "next/server";
import { failure } from "@/lib/api";
import { getSession, setSession } from "@/lib/session";
import { sessionSchema } from "@/lib/workflow";
export async function GET() {
  try {
    return NextResponse.json({ user: await getSession() });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    const { role } = sessionSchema.parse(await request.json());
    return NextResponse.json({ user: await setSession(role) });
  } catch (error) {
    return failure(error);
  }
}
