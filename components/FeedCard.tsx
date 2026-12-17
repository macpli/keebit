"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import * as UI from "@/components/ui/index";
import { ArrowRight } from "lucide-react";
import defaultUserImage from "../public/default-user-image.png";

import { PatternPlaceholder } from "./PatternPlaceholder";
import { Collection } from "@/types/collection";
import getCollectionDetails from "@/app/(root)/_actions/getCollectionDetails";
import { base64ToImage } from "@/lib/base64ToImage";
import type { PublicCollectionFeedItem } from "@/app/(root)/_actions/getPublicCollections";

interface FeedCardProps {
  collection: Collection | PublicCollectionFeedItem;
  variant?: "feed" | "profile";
}

function isEnrichedFeedItem(
  col: Collection | PublicCollectionFeedItem
): col is PublicCollectionFeedItem {
  return "authorUsername" in col && Array.isArray(col.items);
}

export default function FeedCard({
  collection,
  variant = "feed",
}: FeedCardProps) {
  const enriched = isEnrichedFeedItem(collection);
  const [fallbackAuthor, setFallbackAuthor] = useState<{
    username: string;
    image: string | null;
  } | null>(
    enriched
      ? {
          username: collection.authorUsername || collection.authorName,
          image: collection.authorImage,
        }
      : null
  );

  const imageUrl = collection.image ? base64ToImage(collection.image) : "";
  const realItems = enriched ? collection.items : [];
  const uniqueItemTypes = Array.from(
    new Set(realItems.map((i) => i.itemType).filter(Boolean))
  ).slice(0, 4);

  useEffect(() => {
    if (enriched) return;
    let active = true;
    getCollectionDetails(collection.userId, collection.id)
      .then((details) => {
        if (!active || !details) return;
        setFallbackAuthor({
          username: details.username || details.user_name || "User",
          image: details.user_image || null,
        });
      })
      .catch((err) => console.error("Error fetching collection details:", err));
    return () => {
      active = false;
    };
  }, [enriched, collection.id, collection.userId]);

  const authorName = fallbackAuthor?.username || "Builder";
  const authorImage = fallbackAuthor?.image || defaultUserImage.src;

  return (
    <UI.Card className="overflow-hidden flex flex-col">
      <UI.CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Link href={`/profile/${collection.userId}`}>
              <UI.Avatar className="w-10 h-10 border">
                <UI.AvatarImage src={authorImage} alt={authorName} />
                <UI.AvatarFallback>
                  {authorName.slice(0, 2).toUpperCase()}
                </UI.AvatarFallback>
              </UI.Avatar>
            </Link>
            <div>
              <UI.CardTitle className="text-base">
                <Link
                  href={`/collections/${collection.id}`}
                  className="hover:underline"
                >
                  {collection.name}
                </Link>
              </UI.CardTitle>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Link
                  href={`/profile/${collection.userId}`}
                  className="hover:underline hover:text-foreground"
                >
                  @{authorName}
                </Link>
                <span>•</span>
                <span>
                  {collection.createdAt
                    ? new Date(collection.createdAt).toLocaleDateString()
                    : ""}
                </span>
              </div>
            </div>
          </div>
        </div>
        {collection.description && (
          <UI.CardDescription className="mt-2">
            {collection.description}
          </UI.CardDescription>
        )}
        {uniqueItemTypes.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {uniqueItemTypes.map((typeName) => (
              <UI.Badge key={typeName} variant="outline">
                {typeName}
              </UI.Badge>
            ))}
          </div>
        )}
      </UI.CardHeader>

      <UI.CardContent className="pb-3 flex-1">
        <Link href={`/collections/${collection.id}`} className="block">
          <div className="relative h-56 bg-muted/20 rounded-md mb-4 overflow-hidden">
            {collection.image ? (
              <Image
                src={imageUrl}
                alt={collection.name}
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover"
              />
            ) : (
              <PatternPlaceholder name={collection.name} />
            )}
          </div>
        </Link>

        {variant === "feed" && (
          <div>
            <h4 className="text-sm font-semibold mb-2">
              Items in this collection ({realItems.length})
            </h4>
            {realItems.length > 0 ? (
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
                {realItems.slice(0, 6).map((item) => (
                  <li
                    key={item.id}
                    className="text-sm flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      {item.name}
                      {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                    </span>
                    <UI.Badge variant="outline" className="text-xs shrink-0">
                      {item.itemType}
                    </UI.Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                No items added to this collection yet.
              </p>
            )}
            {realItems.length > 6 && (
              <p className="text-xs text-muted-foreground mt-2">
                +{realItems.length - 6} more items
              </p>
            )}
          </div>
        )}
      </UI.CardContent>

      <UI.CardFooter className="border-t pt-3 flex justify-end">
        <UI.Button variant="outline" size="sm" asChild>
          <Link href={`/collections/${collection.id}`} className="gap-1.5">
            View Collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </UI.Button>
      </UI.CardFooter>
    </UI.Card>
  );
}
