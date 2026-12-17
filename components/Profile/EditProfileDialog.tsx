"use client";

import React, { useEffect, useState } from "react";
import * as UI from "@/components/ui/index";
import updateUserProfile, {
  type UpdateProfileInput,
} from "@/app/(root)/_actions/updateUserProfile";

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValues: {
    name: string;
    username: string;
    bio: string;
    location: string;
    website: string;
    switchPreference: string;
    layoutPreference: string;
    keyboardPreferences: string[];
  };
  onSaved: (updated: UpdateProfileInput) => void;
}

export default function EditProfileDialog({
  open,
  onOpenChange,
  initialValues,
  onSaved,
}: EditProfileDialogProps) {
  const [name, setName] = useState(initialValues.name || "");
  const [username, setUsername] = useState(initialValues.username || "");
  const [bio, setBio] = useState(initialValues.bio || "");
  const [location, setLocation] = useState(initialValues.location || "");
  const [website, setWebsite] = useState(initialValues.website || "");
  const [switchPreference, setSwitchPreference] = useState(
    initialValues.switchPreference || ""
  );
  const [layoutPreference, setLayoutPreference] = useState(
    initialValues.layoutPreference || ""
  );
  const [preferencesText, setPreferencesText] = useState(
    (initialValues.keyboardPreferences || []).join(", ")
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialValues.name || "");
    setUsername(initialValues.username || "");
    setBio(initialValues.bio || "");
    setLocation(initialValues.location || "");
    setWebsite(initialValues.website || "");
    setSwitchPreference(initialValues.switchPreference || "");
    setLayoutPreference(initialValues.layoutPreference || "");
    setPreferencesText((initialValues.keyboardPreferences || []).join(", "));
    setError(null);
  }, [open, initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Display name is required.");
      return;
    }

    setIsSaving(true);
    setError(null);

    const payload: UpdateProfileInput = {
      name: name.trim(),
      username: username.trim(),
      bio: bio.trim(),
      location: location.trim(),
      website: website.trim(),
      switchPreference: switchPreference.trim(),
      layoutPreference: layoutPreference.trim(),
      keyboardPreferences: preferencesText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    try {
      await updateUserProfile(payload);
      onSaved(payload);
      onOpenChange(false);
    } catch (err: any) {
      console.error("Failed to update profile:", err);
      setError(err?.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <UI.Dialog open={open} onOpenChange={onOpenChange}>
      <UI.DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <UI.DialogHeader>
          <UI.DialogTitle>Edit Profile</UI.DialogTitle>
          <UI.DialogDescription>
            Update your public profile details and keyboard preferences.
          </UI.DialogDescription>
        </UI.DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-md p-2.5">
              {error}
            </p>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-name">Display Name</UI.Label>
              <UI.Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-username">Username</UI.Label>
              <UI.Input
                id="profile-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="demo_builder"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <UI.Label htmlFor="profile-bio">Bio</UI.Label>
            <UI.Textarea
              id="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other enthusiasts about your builds..."
              rows={3}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-location">Location</UI.Label>
              <UI.Input
                id="profile-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Warsaw, PL"
              />
            </div>

            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-website">Website</UI.Label>
              <UI.Input
                id="profile-website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-switch">Switch Preference</UI.Label>
              <UI.Input
                id="profile-switch"
                value={switchPreference}
                onChange={(e) => setSwitchPreference(e.target.value)}
                placeholder="Tactile / Linear / Clicky"
              />
            </div>

            <div className="space-y-1.5">
              <UI.Label htmlFor="profile-layout">Layout Preference</UI.Label>
              <UI.Input
                id="profile-layout"
                value={layoutPreference}
                onChange={(e) => setLayoutPreference(e.target.value)}
                placeholder="65% / 75% / TKL"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <UI.Label htmlFor="profile-prefs">
              Keyboard Preferences (comma-separated)
            </UI.Label>
            <UI.Input
              id="profile-prefs"
              value={preferencesText}
              onChange={(e) => setPreferencesText(e.target.value)}
              placeholder="Gasket Mount, Hot-Swap, PBT Keycaps"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <UI.Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </UI.Button>
            <UI.Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </UI.Button>
          </div>
        </form>
      </UI.DialogContent>
    </UI.Dialog>
  );
}
