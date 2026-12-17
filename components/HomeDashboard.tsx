"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { Collection } from "@/types/collection";
import type { PublicCollectionFeedItem } from "@/app/(root)/_actions/getPublicCollections";
import type { FollowedUser } from "@/app/(root)/_actions/getFollowedUsers";

import { CollectionCard } from "@/components/CollectionCard";
import FeedCard from "@/components/FeedCard";
import CreateCollectionDialog from "@/components/CreateCollectionDialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/index";
import {
  TrendingUp,
  Keyboard,
  PlusCircle,
  Filter,
  Home,
  Search,
  X,
} from "lucide-react";
import Sparkles from "@/public/Sparkles.svg";
import defaultUserImage from "@/public/default-user-image.png";

interface HomeDashboardProps {
  collections: Collection[];
  publicCollections: PublicCollectionFeedItem[];
  followedUsers: FollowedUser[];
}

export default function HomeDashboard({
  collections,
  publicCollections,
  followedUsers,
}: HomeDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("collections");
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "name">("newest");

  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    (activeTab === "collections" && visibilityFilter !== "all" ? 1 : 0) +
    (sortOrder !== "newest" ? 1 : 0);

  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = collections.filter((c) => {
      const isPub = Boolean(c.isPublic ?? (c as any).is_public);
      if (visibilityFilter === "public" && !isPub) return false;
      if (visibilityFilter === "private" && isPub) return false;
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === "oldest" ? timeA - timeB : timeB - timeA;
    });
  }, [collections, searchQuery, visibilityFilter, sortOrder]);

  const filteredFeed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publicCollections.filter((c) => {
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.authorUsername || "").toLowerCase().includes(q) ||
        (c.authorName || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === "oldest" ? timeA - timeB : timeB - timeA;
    });
  }, [publicCollections, searchQuery, sortOrder]);

  const resetFilters = () => {
    setSearchQuery("");
    setVisibilityFilter("all");
    setSortOrder("newest");
  };

  return (
    <div className="container mx-auto p-4 grid md:grid-cols-[180px_1fr] gap-8">
      <aside>
        <div className="sticky top-20 space-y-6">
          <div className="space-y-1">
            <Button variant="ghost" className="w-full justify-start gap-2" asChild>
              <Link href="/">
                <Home className="h-4 w-4" />
                Home
              </Link>
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2" asChild>
              <Link href="/toolbox">
                <Image
                  src={Sparkles}
                  alt="AI Detection sparkles"
                  width={18}
                  height={18}
                />
                AI Features
              </Link>
            </Button>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-2 px-2">Following</h3>
            {followedUsers.length > 0 ? (
              <div className="space-y-1">
                {followedUsers.map((user) => (
                  <Button
                    key={user.id}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start gap-2"
                    asChild
                  >
                    <Link href={`/profile/${user.id}`}>
                      <Avatar className="h-6 w-6">
                        <AvatarImage
                          src={user.image || defaultUserImage.src}
                          alt={user.name}
                        />
                        <AvatarFallback>
                          {user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate">{user.name}</span>
                    </Link>
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground px-2">
                Not following anyone yet. Explore the Feed to discover builders!
              </p>
            )}
          </div>
        </div>
      </aside>

      <div>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 gap-4">
            <TabsList className="flex flex-wrap gap-2">
              <TabsTrigger value="collections" className="gap-2">
                <Keyboard className="h-4 w-4" />
                My Collections ({collections.length})
              </TabsTrigger>
              <TabsTrigger value="feed" className="gap-2">
                <TrendingUp className="h-4 w-4" />
                Feed ({publicCollections.length})
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={showFilters || activeFilterCount > 0 ? "secondary" : "outline"}
                onClick={() => setShowFilters((v) => !v)}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filter
                {activeFilterCount > 0 && (
                  <Badge variant="default" className="ml-2 px-1.5 py-0 text-xs">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>

              <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Collection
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
                      router.refresh();
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {showFilters && (
            <div className="mb-6 p-4 border rounded-lg bg-muted/20 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === "collections"
                      ? "Search your collections..."
                      : "Search feed by title, description, or author..."
                  }
                  className="pl-9 bg-background"
                />
              </div>

              {activeTab === "collections" && (
                <Select
                  value={visibilityFilter}
                  onValueChange={(v) =>
                    setVisibilityFilter(v as "all" | "public" | "private")
                  }
                >
                  <SelectTrigger className="w-full sm:w-[150px] bg-background">
                    <SelectValue placeholder="Visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All visibility</SelectItem>
                    <SelectItem value="public">Public only</SelectItem>
                    <SelectItem value="private">Private only</SelectItem>
                  </SelectContent>
                </Select>
              )}

              <Select
                value={sortOrder}
                onValueChange={(v) =>
                  setSortOrder(v as "newest" | "oldest" | "name")
                }
              >
                <SelectTrigger className="w-full sm:w-[150px] bg-background">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="name">Name (A–Z)</SelectItem>
                </SelectContent>
              </Select>

              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          )}

          <TabsContent value="collections">
            {filteredCollections.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCollections.map((collection: Collection) => (
                  <CollectionCard
                    key={collection.id}
                    collection={collection}
                    onMutated={() => router.refresh()}
                  />
                ))}
              </div>
            ) : (
              <div className="border rounded-lg p-12 text-center text-muted-foreground">
                {collections.length === 0 ? (
                  <p>
                    You don&apos;t have any collections yet. Click{" "}
                    <strong>Add Collection</strong> to create your first one!
                  </p>
                ) : (
                  <p>No collections match your current filter.</p>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="feed">
            {filteredFeed.length > 0 ? (
              <div className="grid gap-6">
                {filteredFeed.map((collection) => (
                  <FeedCard key={collection.id} collection={collection} />
                ))}
              </div>
            ) : (
              <div className="border rounded-lg p-12 text-center text-muted-foreground">
                {publicCollections.length === 0
                  ? "No public collections have been published yet."
                  : "No public collections match your search."}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
