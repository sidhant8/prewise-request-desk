import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ApiError, users, type Role } from "./workflow";
import { demoAccounts } from "./demo-accounts";
const cookieName = "prewise_session_v2";
function signature(value: string) {
  const secret =
    process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "local-development-session-secret");
  if (!secret)
    throw new ApiError(
      503,
      "SESSION_UNAVAILABLE",
      "Set SESSION_SECRET to enable sessions.",
    );
  return createHmac("sha256", secret).update(value).digest("hex");
}
export async function setSession(email: string, password: string) {
  const role = (Object.keys(demoAccounts) as Role[]).find(
    (role) =>
      demoAccounts[role].email === email &&
      demoAccounts[role].password === password,
  );
  if (!role)
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Incorrect email or password.",
    );
  const value = `${role}.${Date.now() + 86400000}`;
  (await cookies()).set(cookieName, `${value}.${signature(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 86400,
  });
  return users[role];
}
export async function clearSession() {
  (await cookies()).delete(cookieName);
}
export async function getSession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  const [role, expiry, hash] = token.split(".");
  if (
    (role !== "Creator" && role !== "Reviewer") ||
    !hash ||
    !/^[a-f0-9]{64}$/.test(hash) ||
    !Number.isFinite(Number(expiry)) ||
    Number(expiry) <= Date.now()
  )
    return null;
  const expected = signature(`${role}.${expiry}`);
  if (
    hash.length !== expected.length ||
    !timingSafeEqual(Buffer.from(hash), Buffer.from(expected))
  )
    return null;
  return users[role];
}
export async function requireUser() {
  const user = await getSession();
  if (!user)
    throw new ApiError(
      401,
      "UNAUTHENTICATED",
      "Select a demo account to continue.",
    );
  return user;
}
