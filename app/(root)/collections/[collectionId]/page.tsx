"use client";
import { Collection } from "@/types/collection";
import { useParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";

import { Item } from "@/types/item";
import * as UI from "@/components/ui/index";

import {
  Settings,
  MoreVertical,
  Trash2,
  Pencil,
  Share,
  Lock,
  Globe,
  Component,
  AlertCircle,
  PackageOpen,
  Package,
} from "lucide-react";

import AddItemForm from "@/components/AddItemForm";
import ItemView from "@/components/ItemView/ItemView";
import EditItemForm from "@/components/EditItemForm";
import Spinner from "@/components/Spinner";
import { publishCollection } from "../../_actions/publishCollection";
import deleteItem from "../../_actions/deleteItem";
import moveItemToContainer from "../../_actions/moveItemToContainer";
import removeItemFromContainer from "../../_actions/removeItemFromContainer";
import deleteContainer from "../../_actions/deleteContainer";

interface CollectionStructure extends Collection {
  collectionId?: string;
  userId: string;
  isPublic: boolean;
  containers: {
    containerId: string;
    name: string;
    items: Item[];
  }[];
  itemsWithoutContainers: Item[];
}

export default function CollectionPage() {
  const [collectionData, setCollectionData] = useState<CollectionStructure | null>(null);
  const [itemsWithoutContainers, setItemsWithoutContainers] = useState<Item[]>([]);
  const [containers, setContainers] = useState<CollectionStructure["containers"]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [itemToDisplay, setItemToDisplay] = useState<Item | undefined>(undefined);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<Item | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const [deleteContainerDialogOpen, setDeleteContainerDialogOpen] = useState(false);
  const [containerToDelete, setContainerToDelete] = useState<string | null>(null);

  const params = useParams<{ collectionId: string }>();
  const { data: session } = useSession();

  const isOwner =
    Boolean(session?.user?.id) &&
    Boolean(collectionData?.userId) &&
    String(session?.user?.id) === String(collectionData?.userId);

  const fetchData = useCallback(async () => {
    if (!params.collectionId) return;
    try {
      const res = await fetch(
        `/api/collectionStructure/${params.collectionId}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || "Failed to load collection.");
        setCollectionData(null);
        return;
      }

      const col: CollectionStructure = data.collection;
      const looseItems: Item[] = Array.isArray(col.itemsWithoutContainers)
        ? col.itemsWithoutContainers
        : [];
      const containerList = Array.isArray(col.containers) ? col.containers : [];

      setCollectionData(col);
      setItemsWithoutContainers(looseItems);
      setContainers(containerList);
      setErrorMessage(null);

      // Keep selected item synchronized with fresh data (or clear if deleted)
      setItemToDisplay((prev) => {
        if (!prev) return undefined;
        const allItems: Item[] = [
          ...looseItems,
          ...containerList.flatMap((c) => (Array.isArray(c.items) ? c.items : [])),
        ];
        return allItems.find((i) => i.itemId === prev.itemId);
      });
    } catch (error) {
      console.error("Failed to fetch collection content:", error);
      setErrorMessage("Failed to load collection.");
    } finally {
      setIsLoading(false);
    }
  }, [params.collectionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFormSuccess = async () => {
    setIsCreateDialogOpen(false);
    await fetchData();
  };

  const handleTogglePublish = async () => {
    if (!collectionData) return;
    await publishCollection(params.collectionId, !collectionData.isPublic);
    setIsPublishDialogOpen(false);
    await fetchData();
  };

  const toggleItemView = (item: Item) => {
    if (item.itemId === itemToDisplay?.itemId) {
      setItemToDisplay(undefined);
    } else {
      setItemToDisplay(item);
    }
  };

  const handleEditSuccess = async () => {
    setIsEditDialogOpen(false);
    setItemToEdit(null);
    await fetchData();
  };

  const handleDeleteItem = async (itemId: string) => {
    await deleteItem(itemId);
    setDeleteDialogOpen(false);
    setItemToDelete(null);
    await fetchData();
  };

  const handleMoveItemToContainer = async (
    itemId: string,
    containerId: string
  ) => {
    await moveItemToContainer(itemId, containerId);
    await fetchData();
  };

  const handleRemoveItemFromContainer = async (itemId: string) => {
    await removeItemFromContainer(itemId);
    await fetchData();
  };

  const handleDeleteContainer = async (containerId: string) => {
    await deleteContainer(containerId);
    setDeleteContainerDialogOpen(false);
    setContainerToDelete(null);
    await fetchData();
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (errorMessage || !collectionData) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h1 className="text-2xl font-bold mb-2">Collection unavailable</h1>
        <p className="text-muted-foreground">
          {errorMessage || "Collection not found."}
        </p>
      </div>
    );
  }

  const isPublic = Boolean(collectionData.isPublic);

  return (
    <div className="container mx-auto p-6">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h1 className="text-2xl font-bold">{collectionData.name}</h1>
        <UI.Badge variant={isPublic ? "default" : "secondary"} className="gap-1">
          {isPublic ? (
            <>
              <Globe className="h-3 w-3" /> Public
            </>
          ) : (
            <>
              <Lock className="h-3 w-3" /> Private
            </>
          )}
        </UI.Badge>
      </div>
      {collectionData.description && (
        <p className="text-muted-foreground">{collectionData.description}</p>
      )}

      <UI.Separator className="mt-3 mb-6" />

      {isOwner && (
        <div className="flex gap-3 mb-4">
          {/* Add new item / container / item type */}
          <UI.Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <UI.DialogTrigger asChild>
              <UI.Button variant="outline">New</UI.Button>
            </UI.DialogTrigger>

            <UI.DialogContent className="sm:max-w-[460px] max-h-[90vh] overflow-y-auto">
              <UI.DialogHeader>
                <UI.DialogTitle>Add new</UI.DialogTitle>
                <UI.DialogDescription>
                  Create a container, add an item, or define a custom item type.
                </UI.DialogDescription>
              </UI.DialogHeader>

              <AddItemForm
                collectionId={params.collectionId}
                onSuccess={handleFormSuccess}
              />
            </UI.DialogContent>
          </UI.Dialog>

          {/* Publish / Unpublish collection dialog */}
          <UI.Dialog
            open={isPublishDialogOpen}
            onOpenChange={setIsPublishDialogOpen}
          >
            <UI.DialogTrigger asChild>
              <UI.Button variant="outline">
                {isPublic ? (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    Make Private
                  </>
                ) : (
                  <>
                    <Share className="h-4 w-4 mr-2" />
                    Publish
                  </>
                )}
              </UI.Button>
            </UI.DialogTrigger>
            <UI.DialogContent>
              <UI.DialogHeader>
                <UI.DialogTitle>
                  {isPublic ? "Make collection private" : "Publish collection"}
                </UI.DialogTitle>
                <UI.DialogDescription>
                  {isPublic
                    ? "This collection will be hidden from the public feed and other users."
                    : "Are you sure you want to publish this collection to the public feed?"}
                </UI.DialogDescription>
              </UI.DialogHeader>

              <div className="flex justify-end gap-3 mt-2">
                <UI.Button
                  variant="outline"
                  onClick={() => setIsPublishDialogOpen(false)}
                >
                  Cancel
                </UI.Button>
                <UI.Button onClick={handleTogglePublish}>
                  {isPublic ? "Make Private" : "Publish"}
                </UI.Button>
              </div>
            </UI.DialogContent>
          </UI.Dialog>
        </div>
      )}

      <ItemView item={itemToDisplay} />

      <UI.ResizablePanelGroup
        direction="horizontal"
        className="min-h-[260px] rounded-lg border mt-4"
      >
        {/* Loose Items Panel */}
        <UI.ResizablePanel defaultSize={50}>
          <div className="flex flex-col h-full">
            <div className="flex gap-2 items-center p-4 border-b">
              <Component className="h-5 w-5" />
              <h2 className="text-xl font-semibold">
                Items ({itemsWithoutContainers.length})
              </h2>
            </div>

            <UI.ScrollArea className="flex-1 max-h-[700px] overflow-auto">
              <div className="p-4 space-y-2">
                {itemsWithoutContainers.length > 0 ? (
                  itemsWithoutContainers.map((item: Item) => {
                    const selected = itemToDisplay?.itemId === item.itemId;
                    return (
                      <div
                        key={item.itemId}
                        className={`p-2 rounded-md flex gap-2 items-center justify-between transition-colors ${
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-card hover:bg-muted border"
                        }`}
                      >
                        <div
                          onClick={() => toggleItemView(item)}
                          className="flex-1 min-w-0 p-2 rounded-md cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium truncate">
                              {item.itemName}
                            </h3>
                            <UI.Badge
                              variant={selected ? "secondary" : "outline"}
                              className="text-xs shrink-0"
                            >
                              {item.itemType}
                            </UI.Badge>
                          </div>
                          {item.description && (
                            <p
                              className={`text-sm mt-0.5 line-clamp-2 ${
                                selected
                                  ? "text-primary-foreground/80"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {item.description}
                            </p>
                          )}
                          <p
                            className={`text-xs mt-1 ${
                              selected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            }`}
                          >
                            Quantity: {item.quantity}
                          </p>
                        </div>

                        {isOwner && (
                          <UI.DropdownMenu>
                            <UI.DropdownMenuTrigger asChild>
                              <UI.Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0"
                              >
                                <Settings className="h-4 w-4" />
                                <span className="sr-only">Item actions</span>
                              </UI.Button>
                            </UI.DropdownMenuTrigger>

                            <UI.DropdownMenuContent align="end">
                              {containers.length > 0 && (
                                <UI.DropdownMenuGroup>
                                  <UI.DropdownMenuSub>
                                    <UI.DropdownMenuSubTrigger>
                                      Move to a container
                                    </UI.DropdownMenuSubTrigger>
                                    <UI.DropdownMenuPortal>
                                      <UI.DropdownMenuSubContent>
                                        {containers.map((container) => (
                                          <UI.DropdownMenuItem
                                            key={container.containerId}
                                            onClick={() =>
                                              handleMoveItemToContainer(
                                                item.itemId,
                                                container.containerId
                                              )
                                            }
                                          >
                                            {container.name}
                                          </UI.DropdownMenuItem>
                                        ))}
                                      </UI.DropdownMenuSubContent>
                                    </UI.DropdownMenuPortal>
                                  </UI.DropdownMenuSub>
                                </UI.DropdownMenuGroup>
                              )}

                              <UI.DropdownMenuItem
                                onClick={() => {
                                  setItemToEdit(item);
                                  setIsEditDialogOpen(true);
                                }}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </UI.DropdownMenuItem>

                              <UI.DropdownMenuSeparator />

                              <UI.DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => {
                                  setItemToDelete(item.itemId);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </UI.DropdownMenuItem>
                            </UI.DropdownMenuContent>
                          </UI.DropdownMenu>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No ungrouped items in this collection.
                  </p>
                )}
              </div>
            </UI.ScrollArea>
          </div>
        </UI.ResizablePanel>

        <UI.ResizableHandle withHandle />

        {/* Containers Panel */}
        <UI.ResizablePanel defaultSize={50}>
          <div className="flex flex-col h-full">
            <div className="flex p-4 border-b items-center gap-2">
              <Package className="h-5 w-5" />
              <h2 className="text-xl font-semibold">
                Containers ({containers.length})
              </h2>
            </div>

            <UI.ScrollArea className="flex-1 max-h-[700px] overflow-auto">
              <div className="p-4 space-y-4">
                {containers.length > 0 ? (
                  containers.map((container) => (
                    <div
                      key={container.containerId}
                      className="bg-card border p-4 rounded-md shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium flex items-center gap-2">
                          <PackageOpen className="h-4 w-4 text-muted-foreground" />
                          {container.name}
                        </h3>
                        {isOwner && (
                          <UI.DropdownMenu>
                            <UI.DropdownMenuTrigger asChild>
                              <UI.Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Container actions</span>
                              </UI.Button>
                            </UI.DropdownMenuTrigger>
                            <UI.DropdownMenuContent align="end">
                              <UI.DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => {
                                  setContainerToDelete(container.containerId);
                                  setDeleteContainerDialogOpen(true);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete container
                              </UI.DropdownMenuItem>
                            </UI.DropdownMenuContent>
                          </UI.DropdownMenu>
                        )}
                      </div>

                      <div className="p-2 border-l-2 border-muted mt-2 space-y-1.5">
                        {container.items && container.items.length > 0 ? (
                          container.items.map((item: Item) => {
                            const selected =
                              itemToDisplay?.itemId === item.itemId;
                            return (
                              <div
                                key={item.itemId}
                                className={`flex rounded-md gap-2 p-1.5 items-center justify-between transition-colors ${
                                  selected
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-card hover:bg-muted"
                                }`}
                              >
                                <div
                                  onClick={() => toggleItemView(item)}
                                  className="flex-1 min-w-0 p-2 rounded-md cursor-pointer"
                                >
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-medium truncate">
                                      {item.itemName}
                                    </h4>
                                    <UI.Badge
                                      variant={
                                        selected ? "secondary" : "outline"
                                      }
                                      className="text-xs shrink-0"
                                    >
                                      {item.itemType}
                                    </UI.Badge>
                                  </div>
                                  {item.description && (
                                    <p
                                      className={`text-sm mt-0.5 line-clamp-2 ${
                                        selected
                                          ? "text-primary-foreground/80"
                                          : "text-muted-foreground"
                                      }`}
                                    >
                                      {item.description}
                                    </p>
                                  )}
                                  <p
                                    className={`text-xs mt-1 ${
                                      selected
                                        ? "text-primary-foreground/80"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    Quantity: {item.quantity}
                                  </p>
                                </div>

                                {isOwner && (
                                  <UI.DropdownMenu>
                                    <UI.DropdownMenuTrigger asChild>
                                      <UI.Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 shrink-0"
                                      >
                                        <Settings className="h-4 w-4" />
                                        <span className="sr-only">
                                          Item actions
                                        </span>
                                      </UI.Button>
                                    </UI.DropdownMenuTrigger>
                                    <UI.DropdownMenuContent align="end">
                                      <UI.DropdownMenuItem
                                        onClick={() =>
                                          handleRemoveItemFromContainer(
                                            item.itemId
                                          )
                                        }
                                      >
                                        Remove from container
                                      </UI.DropdownMenuItem>

                                      <UI.DropdownMenuItem
                                        onClick={() => {
                                          setItemToEdit(item);
                                          setIsEditDialogOpen(true);
                                        }}
                                      >
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Edit
                                      </UI.DropdownMenuItem>

                                      <UI.DropdownMenuSeparator />

                                      <UI.DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => {
                                          setItemToDelete(item.itemId);
                                          setDeleteDialogOpen(true);
                                        }}
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete
                                      </UI.DropdownMenuItem>
                                    </UI.DropdownMenuContent>
                                  </UI.DropdownMenu>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-xs text-muted-foreground py-2 pl-2">
                            Empty container
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No containers created yet.
                  </p>
                )}
              </div>
            </UI.ScrollArea>
          </div>
        </UI.ResizablePanel>
      </UI.ResizablePanelGroup>

      {/* Edit Item Dialog */}
      <UI.Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setItemToEdit(null);
        }}
      >
        <UI.DialogContent className="sm:max-w-[460px] max-h-[90vh] overflow-y-auto">
          <UI.DialogHeader>
            <UI.DialogTitle>Edit Item</UI.DialogTitle>
            <UI.DialogDescription>
              Edit your item here. Click submit when you&apos;re done.
            </UI.DialogDescription>
          </UI.DialogHeader>

          {itemToEdit && (
            <EditItemForm item={itemToEdit} onSucces={handleEditSuccess} />
          )}
        </UI.DialogContent>
      </UI.Dialog>

      {/* Delete Item Dialog */}
      <UI.AlertDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      >
        {itemToDelete && (
          <UI.AlertDialogContent>
            <UI.AlertDialogHeader>
              <UI.AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-destructive" />
                Delete Item
              </UI.AlertDialogTitle>
              <UI.AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                item from the collection.
              </UI.AlertDialogDescription>
            </UI.AlertDialogHeader>
            <UI.AlertDialogFooter>
              <UI.AlertDialogCancel>Cancel</UI.AlertDialogCancel>
              <UI.AlertDialogAction
                onClick={() => handleDeleteItem(itemToDelete)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </UI.AlertDialogAction>
            </UI.AlertDialogFooter>
          </UI.AlertDialogContent>
        )}
      </UI.AlertDialog>

      {/* Delete Container Dialog */}
      <UI.AlertDialog
        open={deleteContainerDialogOpen}
        onOpenChange={setDeleteContainerDialogOpen}
      >
        {containerToDelete && (
          <UI.AlertDialogContent>
            <UI.AlertDialogHeader>
              <UI.AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-destructive" />
                Delete Container
              </UI.AlertDialogTitle>
              <UI.AlertDialogDescription>
                This action cannot be undone. Items inside the container will be
                moved back to ungrouped items.
              </UI.AlertDialogDescription>
            </UI.AlertDialogHeader>
            <UI.AlertDialogFooter>
              <UI.AlertDialogCancel>Cancel</UI.AlertDialogCancel>
              <UI.AlertDialogAction
                onClick={() => handleDeleteContainer(containerToDelete)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </UI.AlertDialogAction>
            </UI.AlertDialogFooter>
          </UI.AlertDialogContent>
        )}
      </UI.AlertDialog>
    </div>
  );
}
