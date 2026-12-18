import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Dashboard from "./dashboard";

export default async function Page() {
  const user = await getSession();
  if (!user) redirect("/login");
  return <Dashboard user={user} />;
}
