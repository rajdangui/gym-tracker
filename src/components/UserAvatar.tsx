"use client";

import React, { useState } from "react";
import { User } from "lucide-react";

interface UserAvatarProps {
  photoUrl?: string | null;
  name?: string | null;
  sizeClass?: string;
  roundedClass?: string;
  fallbackClass?: string;
  iconClass?: string;
}

export default function UserAvatar({
  photoUrl,
  name,
  sizeClass = "h-8 w-8",
  roundedClass = "rounded-full",
  fallbackClass = "bg-emerald-500/20 text-emerald-300",
  iconClass = "h-4 w-4",
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name ? `${name} profile picture` : "Profile picture"}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} ${roundedClass} shrink-0 object-cover ring-1 ring-white/15`}
      />
    );
  }

  const initial = name?.trim()?.[0]?.toUpperCase();

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${fallbackClass} flex shrink-0 items-center justify-center font-bold`}
    >
      {initial ? (
        <span className="text-xs leading-none">{initial}</span>
      ) : (
        <User className={iconClass} />
      )}
    </div>
  );
}
