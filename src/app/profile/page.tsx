import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const auth = await getCurrentAuth().catch(() => null);
  if (!auth) {
    redirect("/login?next=/profile");
  }

  return <ProfileClient initialAuth={auth} />;
}
