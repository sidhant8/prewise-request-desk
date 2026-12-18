import type { Role } from "./workflow";

// Public credentials for the two evaluation accounts; no personal accounts.
export const demoAccounts: Record<Role, { email: string; password: string }> = {
  Creator: { email: "creator@requestdesk.test", password: "Creator@123" },
  Reviewer: { email: "reviewer@requestdesk.test", password: "Reviewer@123" },
};
