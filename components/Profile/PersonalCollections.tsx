"use client";
import React, { useState } from "react";
import { Collection } from "@/types/collection";
import { CollectionCard } from "../CollectionCard";
import CreateCollectionDialog from "../CreateCollectionDialog";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Tabs,
  TabsList,
  TabsContent,
  TabsTrigger,
} from "../ui";
import { PlusCircle } from "lucide-react";

interface PersonalCollectionsProps {
  collections: Collection[];
  onMutated?: () => void;
}

export default function PersonalCollections({
  collections,
  onMutated,
}: PersonalCollectionsProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);

  const publicCollections = collections.filter(
    (collection) => Boolean(collection.isPublic ?? (collection as any).is_public)
  );
  const privateCollections = collections.filter(
    (collection) => !Boolean(collection.isPublic ?? (collection as any).is_public)
  );

  return (
    <div className="container px-4 mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">My Collections</h2>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="h-4 w-4 mr-2" />
              New Collection
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add collection</DialogTitle>
              <DialogDescription>
                Create your collection here. Click submit when you&apos;re done.
              </DialogDescription>
            </DialogHeader>
            <CreateCollectionDialog
              type="add"
              onClose={() => {
                setIsAddOpen(false);
                onMutated?.();
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="mb-6">
          <TabsTrigger value="all" className="gap-2">
            All ({collections.length})
          </TabsTrigger>
          <TabsTrigger value="private" className="gap-2">
            Private ({privateCollections.length})
          </TabsTrigger>
          <TabsTrigger value="public" className="gap-2">
            Public ({publicCollections.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          {collections.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {collections.map((collection: Collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  onMutated={onMutated}
                />
              ))}
            </div>
          ) : (
            <div className="border rounded-lg p-10 text-center text-muted-foreground">
              No collections yet. Click <strong>New Collection</strong> to add one.
            </div>
          )}
        </TabsContent>

        <TabsContent value="private">
          {privateCollections.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {privateCollections.map((collection: Collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  onMutated={onMutated}
                />
              ))}
            </div>
          ) : (
            <div className="border rounded-lg p-10 text-center text-muted-foreground">
              You have no private collections.
            </div>
          )}
        </TabsContent>

        <TabsContent value="public">
          {publicCollections.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publicCollections.map((collection: Collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  onMutated={onMutated}
                />
              ))}
            </div>
          ) : (
            <div className="border rounded-lg p-10 text-center text-muted-foreground">
              You have not published any collections yet.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
