import { NextResponse } from "next/server";
import { failure } from "@/lib/api";
import { clearSession, getSession, setSession } from "@/lib/session";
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
    const { email, password } = sessionSchema.parse(await request.json());
    return NextResponse.json({ user: await setSession(email, password) });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE() {
  try {
    await clearSession();
    return NextResponse.json({ user: null });
  } catch (error) {
    return failure(error);
  }
}
