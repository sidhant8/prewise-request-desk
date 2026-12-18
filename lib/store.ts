import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import {
  ApiError,
  users,
  validateTransition,
  type RequestRecord,
  type Status,
  type User,
} from "./workflow";
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const db =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const seed = (): RequestRecord[] => {
  const examples: Array<[string, string, Status]> = [
    [
      "Design software subscription",
      "Annual Figma subscription for the product design team.",
      "Submitted",
    ],
    [
      "New laptop for onboarding",
      "Purchase a laptop for the incoming engineering team member.",
      "Draft",
    ],
    [
      "Customer research incentives",
      "Budget for participant incentives for upcoming user interviews.",
      "Approved",
    ],
    [
      "Team offsite venue",
      "Reserve a venue for the quarterly team planning session.",
      "Rejected",
    ],
    [
      "Cloud infrastructure upgrade",
      "Increase staging capacity for integration testing.",
      "Submitted",
    ],
  ];
  return examples.map(([title, description, status], i) => ({
    id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    title,
    description,
    status,
    createdBy: users.Creator.id,
    createdAt: new Date(Date.now() - i * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - i * 86400000).toISOString(),
  }));
};
const shared = globalThis as typeof globalThis & {
  requestRecords?: Map<string, RequestRecord>;
};
const records = (shared.requestRecords ??= new Map(
  seed().map((record) => [record.id, record]),
));
function storage() {
  if (Boolean(url) !== Boolean(key))
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "Configure both Supabase environment variables.",
    );
  return db;
}
function check(error: unknown) {
  if (error) throw error;
}
export async function listRequests(user: User): Promise<RequestRecord[]> {
  const client = storage();
  if (client) {
    let query = client
      .from("requests")
      .select("*")
      .order("createdAt", { ascending: false });
    if (user.role === "Creator") query = query.eq("createdBy", user.id);
    else query = query.neq("status", "Draft");
    const { data, error } = await query;
    check(error);
    return data as RequestRecord[];
  }
  return [...records.values()]
    .filter((r) =>
      user.role === "Creator" ? r.createdBy === user.id : r.status !== "Draft",
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function createRequest(
  input: { title: string; description: string },
  user: User,
): Promise<RequestRecord> {
  if (user.role !== "Creator")
    throw new ApiError(403, "FORBIDDEN", "Only creators can create requests.");
  const now = new Date().toISOString();
  const record: RequestRecord = {
    ...input,
    id: randomUUID(),
    status: "Draft",
    createdBy: user.id,
    createdAt: now,
    updatedAt: now,
  };
  const client = storage();
  if (client) {
    const { error } = await client.from("requests").insert(record);
    check(error);
  } else records.set(record.id, record);
  return record;
}
export async function transitionRequest(
  id: string,
  target: Status,
  user: User,
): Promise<RequestRecord> {
  const client = storage();
  let record: RequestRecord | undefined;
  if (client) {
    const { data, error } = await client
      .from("requests")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    check(error);
    record = data as RequestRecord | undefined;
  } else record = records.get(id);
  if (!record) throw new ApiError(404, "NOT_FOUND", "Request not found.");
  validateTransition(record, target, user);
  const updated = {
    ...record,
    status: target,
    updatedAt: new Date().toISOString(),
  };
  if (client) {
    const { data, error } = await client
      .from("requests")
      .update({ status: target, updatedAt: updated.updatedAt })
      .eq("id", id)
      .eq("status", record.status)
      .select()
      .maybeSingle();
    check(error);
    if (!data)
      throw new ApiError(
        409,
        "CONFLICT",
        "The request changed. Refresh and try again.",
      );
    return data as RequestRecord;
  }
  records.set(id, updated);
  return updated;
}
