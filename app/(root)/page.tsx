import { auth } from "@/auth";
import { redirect } from "next/navigation";
import getCollections from "./_actions/getCollections";
import getPublicCollections from "./_actions/getPublicCollections";
import getFollowedUsers from "./_actions/getFollowedUsers";
import HomeDashboard from "@/components/HomeDashboard";

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const [collections, publicCollections, followedUsers] = await Promise.all([
    getCollections(session.user.id).catch((err) => {
      console.error("Failed to fetch collections:", err);
      return [];
    }),
    getPublicCollections().catch((err) => {
      console.error("Failed to fetch public collections:", err);
      return [];
    }),
    getFollowedUsers().catch((err) => {
      console.error("Failed to fetch followed users:", err);
      return [];
    }),
  ]);

  return (
    <HomeDashboard
      collections={collections}
      publicCollections={publicCollections}
      followedUsers={followedUsers}
    />
  );
}
