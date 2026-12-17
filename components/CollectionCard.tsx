'use client';
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";

import { PatternPlaceholder } from "./PatternPlaceholder";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Separator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/index";
import {
  Share,
  Lock,
  Globe,
  FolderIcon,
  AlertCircle,
  Trash2,
  Pencil,
  MoreVertical,
} from "lucide-react";

import { Collection } from "@/types/collection";
import { deleteCollection } from "@/app/(root)/_actions/deleteCollection";
import CreateCollectionDialog from "./CreateCollectionDialog";
import { getItemsCountAction } from "@/app/(root)/_actions/getItemsCountAction";
import { publishCollection } from "@/app/(root)/_actions/publishCollection";
import { base64ToImage } from "@/lib/base64ToImage";

export function CollectionCard({
  collection,
  onMutated,
}: {
  collection: Collection;
  onMutated?: () => void;
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [collectionToDelete, setCollectionToDelete] = useState<string | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [itemCount, setItemCount] = useState<number>(0);
  const [isBusy, setIsBusy] = useState(false);

  const fetchedItems = useRef<string | null>(null);
  const imageUrl = collection.image ? base64ToImage(collection.image) : "";
  const isPublic = Boolean(
    collection.isPublic ?? (collection as any).is_public
  );

  const handleSubmitEdit = () => {
    setEditDialogOpen(false);
    onMutated?.();
  };

  const handleToggleVisibility = async (collectionId: string) => {
    setIsBusy(true);
    try {
      await publishCollection(collectionId, !isPublic);
      setPublishDialogOpen(false);
      onMutated?.();
    } catch (err) {
      console.error("Failed to update collection visibility:", err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteCollection = (collectionId: string) => {
    setCollectionToDelete(collectionId);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteCollection = async () => {
    if (collectionToDelete === null) return;
    setIsBusy(true);
    try {
      await deleteCollection(collectionToDelete);
      setCollectionToDelete(null);
      setDeleteDialogOpen(false);
      onMutated?.();
    } catch (err) {
      console.error("Failed to delete collection:", err);
    } finally {
      setIsBusy(false);
    }
  };

  useEffect(() => {
    const getItems = async (collectionId: string) => {
      try {
        const res = await getItemsCountAction(collectionId);
        setItemCount(Number(res?.count ?? 0));
      } catch (err) {
        console.error("Failed to fetch item count:", err);
      }
    };

    if (collection?.id && fetchedItems.current !== collection.id) {
      getItems(collection.id);
      fetchedItems.current = collection.id;
    }
  }, [collection?.id]);

  return (
    <div>
      <Card className="overflow-hidden flex flex-col h-full">
        <CardHeader className="pb-4 flex flex-row items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderIcon className="h-5 w-5 shrink-0" />
              <span className="truncate">{collection.name}</span>
            </CardTitle>
            <CardDescription className="line-clamp-2 mt-1">
              {collection.description || "No description"}
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => setPublishDialogOpen(true)}>
                {isPublic ? (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Make Private
                  </>
                ) : (
                  <>
                    <Share className="mr-2 h-4 w-4" />
                    Publish
                  </>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => handleDeleteCollection(collection.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>

        <CardContent className="mt-auto">
          <div className="h-40 bg-muted/20 rounded-md mb-4 overflow-hidden">
            <div className="w-full h-full flex items-center justify-center relative">
              {!collection.image ? (
                <PatternPlaceholder name={collection.name} />
              ) : (
                <Image
                  src={imageUrl}
                  alt={`${collection.name} preview`}
                  width={350}
                  height={150}
                  className="object-cover w-full h-full rounded-md"
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </div>
            <Badge variant={isPublic ? "default" : "secondary"} className="gap-1">
              {isPublic ? (
                <>
                  <Globe className="h-3 w-3" /> Public
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" /> Private
                </>
              )}
            </Badge>
          </div>

          <Separator className="my-4" />

          <div className="flex items-center justify-between">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-full"
            >
              <Link href={`/collections/${collection.id}`}>
                Show Collection
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Alert Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete collection?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              collection and all items inside it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteCollection}
              disabled={isBusy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isBusy ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit collection</DialogTitle>
            <DialogDescription>
              Update your collection details below.
            </DialogDescription>
          </DialogHeader>
          <CreateCollectionDialog
            type="edit"
            collectionId={collection.id}
            onClose={handleSubmitEdit}
            collection={collection}
          />
        </DialogContent>
      </Dialog>

      {/* Publish / Unpublish Dialog */}
      <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              {isPublic ? "Make collection private" : "Publish collection"}
            </DialogTitle>
            <DialogDescription>
              {isPublic
                ? "This collection will be removed from the public feed and hidden from other users."
                : "This collection will become visible to everyone in the public feed and on your profile."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setPublishDialogOpen(false)}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              onClick={() => handleToggleVisibility(collection.id)}
              disabled={isBusy}
            >
              {isBusy
                ? "Updating..."
                : isPublic
                ? "Make Private"
                : "Publish"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
