"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Item } from "@/types/item";
import {
  ChevronDown,
  ChevronUp,
  CuboidIcon as Cube,
  Image as ImageIcon,
  Rotate3d,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";

import ModelViewer from "@/components/ModelViewer/ModelViewer";
import { base64ToImage } from "@/lib/base64ToImage";
import getDefaultItemTypes from "@/app/(root)/_actions/getDefaultItemTypes";

const ItemView: React.FC<{ item: Item | undefined }> = ({ item }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showModel, setShowModel] = useState(true);
  const [isDefaultType, setIsDefaultType] = useState(false);

  const imageUrl = item?.image ? base64ToImage(item.image) : "";
  const additionalEntries = item?.additionalData
    ? Object.entries(item.additionalData)
    : [];

  useEffect(() => {
    if (!item) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);

    let active = true;
    getDefaultItemTypes()
      .then((defaultTypes) => {
        if (!active) return;
        const matchesDefault = defaultTypes.some(
          (type) => type.name === item.itemType
        );
        setIsDefaultType(matchesDefault);
        if (!matchesDefault) {
          setShowModel(false);
        }
      })
      .catch((err) => console.error("Error loading default item types:", err));

    return () => {
      active = false;
    };
  }, [item]);

  return (
    <div>
      <Collapsible
        open={isOpen && Boolean(item)}
        onOpenChange={setIsOpen}
        className="border rounded-lg"
      >
        <CollapsibleTrigger asChild>
          <div className="flex justify-between items-center p-4 cursor-pointer bg-muted/50">
            <div className="flex items-center gap-2">
              <Cube className="h-5 w-5" />
              <h2 className="text-lg font-medium">
                {item ? item.itemName : "Select an item to preview"}
              </h2>
              {item?.itemType && (
                <Badge variant="outline">{item.itemType}</Badge>
              )}
            </div>
            <Button variant="ghost" size="sm" type="button">
              {isOpen && item ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-4">
            {item ? (
              <div className="grid md:grid-cols-[2fr_1fr] gap-4">
                <div className="relative border rounded-lg h-[400px] overflow-hidden bg-muted/10">
                  {isDefaultType && (
                    <div className="flex absolute top-2 left-2 z-10 p-1.5 rounded-md bg-background/80 backdrop-blur border items-center space-x-2">
                      <ImageIcon className="h-4 w-4" />
                      <Switch
                        checked={showModel}
                        onCheckedChange={setShowModel}
                      />
                      <Rotate3d className="h-4 w-4" />
                    </div>
                  )}

                  {showModel && isDefaultType ? (
                    <ModelViewer item={item} />
                  ) : (
                    <div className="flex items-center justify-center h-full p-4">
                      {imageUrl.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {isDefaultType
                            ? "3D Model Hidden — no custom photo uploaded"
                            : "No image uploaded for this item"}
                        </p>
                      ) : (
                        <div className="relative w-full h-full">
                          <Image
                            src={imageUrl}
                            alt={`${item.itemName} preview`}
                            fill
                            sizes="(max-width: 768px) 100vw, 500px"
                            className="object-contain"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Item Details */}
                <div className="border rounded-lg p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{item.itemName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary">{item.itemType}</Badge>
                      <span className="text-sm text-muted-foreground">
                        Qty: {item.quantity}
                      </span>
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  )}

                  {additionalEntries.length > 0 && (
                    <div className="pt-2 border-t">
                      <h4 className="font-medium text-sm mb-2">
                        Additional Data
                      </h4>
                      <ul className="space-y-1 text-sm">
                        {additionalEntries.map(([key, value]) => (
                          <li key={key}>
                            <strong className="capitalize">{key}:</strong>{" "}
                            {String(value)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Select an item to view details
              </p>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default ItemView;
