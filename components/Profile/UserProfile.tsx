"use client";
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";

import getUserInfo from "@/app/(root)/_actions/getUserInfo";
import { getFollowers } from "@/app/(root)/_actions/getFollowers";
import { getCollectionsCount } from "@/app/(root)/_actions/getCollectionsCount";
import getUserDetails from "@/app/(root)/_actions/getUserDetails";
import addFollow from "@/app/(root)/_actions/addFollow";
import removeFollow from "@/app/(root)/_actions/removeFollow";
import isFollowing from "@/app/(root)/_actions/isFollowing";
import getCollections from "@/app/(root)/_actions/getCollections";

import * as UI from "@/components/ui/index";
import {
  Share2,
  Check,
  Settings,
  CalendarDays,
  Mail,
  Link2,
  MapPin,
} from "lucide-react";
import { Collection } from "@/types/collection";
import { FollowData } from "@/types/followData";
import PersonalCollections from "./PersonalCollections";
import PublicUserCollections from "./PublicUserCollections";
import EditProfileDialog from "./EditProfileDialog";
import Spinner from "@/components/Spinner";
import defaultUserImage from "@/public/default-user-image.png";

interface UserDetails {
  id: string;
  name: string;
  username: string;
  image: string | null;
  bio: string;
  location: string;
  website: string;
  email: string;
  joinDate: Date | string | null;
  keyboardPreferences: string[];
  switchPreference: string;
  layoutPreference: string;
}

function toSafeWebsiteHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const UserProfile = () => {
  const rawParams = useParams();
  const userId = useMemo(() => rawParams?.userId as string, [rawParams]);

  const [userInfo, setUserInfo] = useState<UserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [followers, setFollowers] = useState({ followers: 0, follows: 0 });
  const [isFollowingUser, setIsFollowingUser] = useState(false);
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [collectionCount, setCollectionCount] = useState(0);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const { data: session, status } = useSession();
  const isOwnProfile =
    Boolean(session?.user?.id) && String(session?.user?.id) === String(userId);

  const refreshCollections = useCallback(async () => {
    if (!userId) return;
    try {
      const [collectionsResponse, collectionsData] = await Promise.all([
        getCollections(userId),
        getCollectionsCount(userId),
      ]);
      setCollections(collectionsResponse || []);
      setCollectionCount(Number(collectionsData?.count ?? 0));
    } catch (err) {
      console.error("Failed to refresh profile collections:", err);
    }
  }, [userId]);

  const refreshFollowState = useCallback(async () => {
    if (!userId || !session?.user?.id) return;
    try {
      const [followersData, followingResult] = await Promise.all([
        getFollowers(userId),
        isFollowing({
          user_id: String(session.user.id),
          followed_id: userId,
        }),
      ]);
      setFollowers({
        followers: Number(followersData?.followers ?? 0),
        follows: Number(followersData?.follows ?? 0),
      });
      setIsFollowingUser(Boolean(followingResult));
    } catch (err) {
      console.error("Failed to fetch follow state:", err);
    }
  }, [userId, session?.user?.id]);

  useEffect(() => {
    if (status !== "authenticated" || !userId) return;
    let active = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setNotFound(false);
      try {
        const [userInfoResponse, userDetailsResponse] = await Promise.all([
          getUserInfo(userId),
          getUserDetails(userId),
        ]);

        if (!active) return;

        if (!userInfoResponse) {
          setUserInfo(null);
          setNotFound(true);
          return;
        }

        const { id: _detailsId, ...restDetails } = userDetailsResponse || {};
        setUserInfo({
          id: String(userInfoResponse.id),
          name: userInfoResponse.name || "Builder",
          username: userInfoResponse.username || "",
          image: userInfoResponse.image || null,
          email: userInfoResponse.email || "",
          bio: restDetails.bio || "",
          location: restDetails.location || "",
          website: restDetails.website || "",
          joinDate: restDetails.joinDate || userInfoResponse.created_at || null,
          keyboardPreferences: Array.isArray(restDetails.keyboardPreferences)
            ? restDetails.keyboardPreferences
            : [],
          switchPreference: restDetails.switchPreference || "",
          layoutPreference: restDetails.layoutPreference || "",
        });

        await Promise.all([refreshCollections(), refreshFollowState()]);
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [userId, status, refreshCollections, refreshFollowState]);

  const handleToggleFollow = async () => {
    if (!session?.user?.id || isFollowBusy || isOwnProfile) return;
    setIsFollowBusy(true);
    try {
      if (isFollowingUser) {
        await removeFollow(userId);
      } else {
        const followData: FollowData = {
          user_id: String(session.user.id),
          followed_id: userId,
        };
        await addFollow(followData);
      }
      await refreshFollowState();
    } catch (err) {
      console.error("Failed to toggle follow:", err);
    } finally {
      setIsFollowBusy(false);
    }
  };

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch (err) {
      console.error("Failed to copy profile link:", err);
    }
  };

  if (!userId) return null;

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (notFound || !userInfo) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h1 className="text-2xl font-bold mb-2">User not found</h1>
        <p className="text-muted-foreground">
          The profile you are looking for does not exist.
        </p>
      </div>
    );
  }

  const hasPreferences =
    (userInfo.keyboardPreferences?.length ?? 0) > 0 ||
    Boolean(userInfo.switchPreference) ||
    Boolean(userInfo.layoutPreference);

  return (
    <div className="min-h-screen bg-background pb-12">
      <div className="relative">
        {/* Background Cover */}
        <div className="h-48 w-full bg-gradient-to-r from-primary/20 to-primary/5 relative">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 grid grid-cols-12 grid-rows-6 opacity-10">
              {Array.from({ length: 72 }).map((_, i) => (
                <div
                  key={i}
                  className="border rounded-full m-1 border-primary"
                ></div>
              ))}
            </div>
          </div>
        </div>

        <div className="container px-4 mr-auto ml-auto">
          <div className="relative -mt-20 bg-background rounded-lg border shadow-sm p-6">
            <div className="flex flex-col md:flex-row gap-12">
              {/* Avatar and basic info */}
              <div className="flex flex-col items-center md:items-start">
                <UI.Avatar className="h-32 w-32 border-4 border-background shadow-sm">
                  <UI.AvatarImage
                    src={userInfo.image || defaultUserImage.src}
                    alt={userInfo.name}
                  />
                  <UI.AvatarFallback className="text-2xl">
                    {userInfo.name.slice(0, 2).toUpperCase()}
                  </UI.AvatarFallback>
                </UI.Avatar>

                <div className="mt-4 text-center md:text-left">
                  <h1 className="text-2xl font-bold">{userInfo.name}</h1>
                  {(userInfo.username || userInfo.name) && (
                    <p className="text-muted-foreground">
                      @{userInfo.username || userInfo.name}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  {isOwnProfile ? (
                    <UI.Button
                      variant="outline"
                      onClick={() => setIsEditOpen(true)}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Profile
                    </UI.Button>
                  ) : (
                    status === "authenticated" && (
                      <UI.Button
                        variant={isFollowingUser ? "outline" : "default"}
                        onClick={handleToggleFollow}
                        disabled={isFollowBusy}
                      >
                        {isFollowBusy
                          ? "Updating..."
                          : isFollowingUser
                          ? "Unfollow"
                          : "Follow"}
                      </UI.Button>
                    )
                  )}

                  <UI.Button variant="outline" onClick={handleShareProfile}>
                    {copiedShare ? (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                      </>
                    )}
                  </UI.Button>
                </div>
              </div>

              {/* Bio and stats */}
              <div className="flex-1 mt-6 md:mt-0">
                <div className="flex flex-col md:flex-row justify-between gap-6">
                  <div className="max-w-2xl">
                    {userInfo.bio && (
                      <p className="text-sm mb-4">{userInfo.bio}</p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4 text-sm">
                      {userInfo.location && (
                        <div className="flex items-center text-muted-foreground">
                          <MapPin className="h-4 w-4 mr-2 shrink-0" />
                          <span>{userInfo.location}</span>
                        </div>
                      )}

                      {userInfo.website && (
                        <div className="flex items-center text-muted-foreground">
                          <Link2 className="h-4 w-4 mr-2 shrink-0" />
                          <a
                            href={toSafeWebsiteHref(userInfo.website)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline truncate"
                          >
                            {userInfo.website}
                          </a>
                        </div>
                      )}

                      {isOwnProfile && userInfo.email && (
                        <div className="flex items-center text-muted-foreground">
                          <Mail className="h-4 w-4 mr-2 shrink-0" />
                          <span>{userInfo.email}</span>
                        </div>
                      )}

                      {userInfo.joinDate && (
                        <div className="flex items-center text-muted-foreground">
                          <CalendarDays className="h-4 w-4 mr-2 shrink-0" />
                          <span>
                            Joined{" "}
                            {new Date(userInfo.joinDate).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{collectionCount}</p>
                      <p className="text-xs text-muted-foreground">
                        Collections
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">
                        {followers.followers}
                      </p>
                      <p className="text-xs text-muted-foreground">Followers</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{followers.follows}</p>
                      <p className="text-xs text-muted-foreground">Following</p>
                    </div>
                  </div>
                </div>

                {/* Keyboard preferences */}
                {hasPreferences && (
                  <div className="mt-6">
                    <h3 className="text-sm font-medium mb-2">
                      Keyboard Preferences
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {userInfo.keyboardPreferences?.map((pref, i) => (
                        <UI.Badge key={i} variant="outline">
                          {pref}
                        </UI.Badge>
                      ))}
                      {userInfo.switchPreference && (
                        <UI.Badge variant="outline">
                          {userInfo.switchPreference} Switches
                        </UI.Badge>
                      )}
                      {userInfo.layoutPreference && (
                        <UI.Badge variant="outline">
                          {userInfo.layoutPreference} Layout
                        </UI.Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isOwnProfile ? (
            <PersonalCollections
              collections={collections}
              onMutated={refreshCollections}
            />
          ) : (
            <PublicUserCollections collections={collections} />
          )}
        </div>
      </div>

      {isOwnProfile && (
        <EditProfileDialog
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          initialValues={{
            name: userInfo.name,
            username: userInfo.username,
            bio: userInfo.bio,
            location: userInfo.location,
            website: userInfo.website,
            switchPreference: userInfo.switchPreference,
            layoutPreference: userInfo.layoutPreference,
            keyboardPreferences: userInfo.keyboardPreferences,
          }}
          onSaved={(updated) => {
            setUserInfo((prev) => (prev ? { ...prev, ...updated } : prev));
          }}
        />
      )}
    </div>
  );
};

export default UserProfile;
