import { Collection } from "@/types/collection";
import FeedCard from "../FeedCard";

interface PublicUserCollectionsProps {
  collections: Collection[];
}

export default function PublicUserCollections({
  collections,
}: PublicUserCollectionsProps) {
  const publicOnly = (collections || []).filter((c) =>
    Boolean(c.isPublic ?? (c as any).is_public)
  );

  return (
    <div className="container px-4 mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">Public Collections</h2>
      </div>

      {publicOnly.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publicOnly.map((collection: Collection) => (
            <FeedCard
              key={collection.id}
              collection={collection}
              variant="profile"
            />
          ))}
        </div>
      ) : (
        <div className="border rounded-lg p-10 text-center text-muted-foreground">
          This user has no public collections yet.
        </div>
      )}
    </div>
  );
}
