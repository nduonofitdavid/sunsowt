import { useState } from "react";
import type { AccountUser } from "../lib/api";

type AvatarUser = Pick<AccountUser, "firstname" | "lastname" | "image_path">;

function profileImageUrl(value: string | null) {
  const candidate = value?.trim();
  if (
    !candidate ||
    Array.from(candidate).some(
      (character) =>
        character === "\\" ||
        character.charCodeAt(0) < 32 ||
        character.charCodeAt(0) === 127,
    )
  )
    return null;
  if (candidate.startsWith("/") && !candidate.startsWith("//"))
    return candidate;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export default function ProfileAvatar({
  user,
  className = "size-10",
}: {
  user: AvatarUser;
  className?: string;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const imageUrl = profileImageUrl(user.image_path);
  const name = [user.firstname, user.lastname].filter(Boolean).join(" ");
  const initials =
    [user.firstname, user.lastname]
      .map((part) => Array.from(part.trim())[0] || "")
      .join("")
      .toLocaleUpperCase() || "S";

  return (
    <span
      role="img"
      aria-label={`${name || "Your"} profile picture`}
      className={`inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-display font-semibold text-ink ${className}`}
    >
      {imageUrl && imageUrl !== failedSource ? (
        <img
          src={imageUrl}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(imageUrl)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
