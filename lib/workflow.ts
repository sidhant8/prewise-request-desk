import { z } from "zod";

export const statuses = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
] as const;
export type Status = (typeof statuses)[number];
export type Role = "Creator" | "Reviewer";
export type User = { id: string; role: Role; name: string };
export type RequestRecord = {
  id: string;
  title: string;
  description: string;
  status: Status;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};
export const users: Record<Role, User> = {
  Creator: {
    id: "00000000-0000-4000-8000-000000000001",
    role: "Creator",
    name: "Alex Morgan",
  },
  Reviewer: {
    id: "00000000-0000-4000-8000-000000000002",
    role: "Reviewer",
    name: "Jamie Chen",
  },
};
export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(3000),
});
export const transitionSchema = z.strictObject({ status: z.enum(statuses) });
export const sessionSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(200),
});
export const extractionSchema = z.strictObject({
  text: z.string().trim().min(1).max(6000),
});
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function validateTransition(
  request: RequestRecord,
  target: Status,
  user: User,
) {
  const creator = user.role === "Creator";
  if (creator && request.createdBy !== user.id)
    throw new ApiError(
      403,
      "FORBIDDEN",
      "You can only manage your own requests.",
    );
  if ((target === "Submitted" || target === "Cancelled") && !creator)
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Only creators can submit or cancel requests.",
    );
  if ((target === "Approved" || target === "Rejected") && creator)
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Only reviewers can approve or reject requests.",
    );
  const allowed: Record<Status, Status[]> = {
    Draft: ["Submitted", "Cancelled"],
    Submitted: ["Approved", "Rejected", "Cancelled"],
    Approved: [],
    Rejected: [],
    Cancelled: [],
  };
  if (!allowed[request.status].includes(target))
    throw new ApiError(
      409,
      "INVALID_TRANSITION",
      `Cannot change a ${request.status.toLowerCase()} request to ${target.toLowerCase()}.`,
    );
}
export function actionsFor(request: RequestRecord, user: User): Status[] {
  return statuses.filter((status) => {
    try {
      validateTransition(request, status, user);
      return true;
    } catch {
      return false;
    }
  });
}
