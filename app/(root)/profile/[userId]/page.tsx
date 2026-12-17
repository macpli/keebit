import { auth } from "@/auth";
import { redirect } from "next/navigation";
import UserProfile from "@/components/Profile/UserProfile";

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div>
      <UserProfile />
    </div>
  );
}
