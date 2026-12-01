import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ArrowUpRight, Camera, Check, ShieldCheck, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { errorMessage } from "../lib/api";
import type { AccountUser } from "../lib/api";
import { cardSurface, feedbackError, feedbackSuccess } from "../lib/ui-styles";
import ProfileAvatar from "./profileavatar.component";

const maxImageSize = 5 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function ProfileForm({ user }: { user: AccountUser }) {
  const { updateProfile } = useAuth();
  const imageInputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const [firstname, setFirstname] = useState(user.firstname);
  const [lastname, setLastname] = useState(user.lastname);
  const [username, setUsername] = useState(user.username || "");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const hasChanges =
    firstname !== user.firstname ||
    lastname !== user.lastname ||
    username !== (user.username || "") ||
    Boolean(image) ||
    removeImage;

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const clearImageSelection = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    setImage(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.currentTarget.files?.[0];
    if (!selected) return;
    setSuccess("");
    if (!imageTypes.has(selected.type) || selected.size > maxImageSize) {
      setError("Choose a JPG, PNG, or WebP image no larger than 5 MB.");
      event.currentTarget.value = "";
      return;
    }
    clearImageSelection();
    const imageUrl = URL.createObjectURL(selected);
    previewRef.current = imageUrl;
    setPreview(imageUrl);
    setImage(selected);
    setRemoveImage(false);
    setError("");
  };

  const reset = () => {
    setFirstname(user.firstname);
    setLastname(user.lastname);
    setUsername(user.username || "");
    clearImageSelection();
    setRemoveImage(false);
    setError("");
    setSuccess("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !hasChanges) return;
    if (!firstname.trim() || !lastname.trim()) {
      setError("Enter your first and last names.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    const form = new FormData();
    form.set("firstname", firstname.trim());
    form.set("lastname", lastname.trim());
    if (username.trim() !== user.username)
      form.set("username", username.trim());
    if (image) form.set("profile_image", image);
    if (removeImage) form.set("remove_profile_image", "true");
    try {
      const saved = await updateProfile(form);
      setFirstname(saved.firstname);
      setLastname(saved.lastname);
      setUsername(saved.username || "");
      clearImageSelection();
      setRemoveImage(false);
      setSuccess("Your profile has been updated.");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <form
        onSubmit={submit}
        className={`${cardSurface} min-w-0 rounded-2xl p-5 sm:p-7`}
      >
        <h2 className="text-xl tracking-tight">Personal information</h2>
        <p className="mt-2 text-xs leading-6 text-foreground/65">
          Make yourself at home. Keep your details and profile photo up to date.
        </p>
        <fieldset disabled={busy} className="mt-6 min-w-0 disabled:opacity-70">
          <legend className="sr-only">Edit your profile</legend>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#e5e0d7] bg-surface-muted/65 p-4">
            {preview ? (
              <img
                src={preview}
                alt="New profile photo preview"
                className="size-16 shrink-0 rounded-full object-cover ring-2 ring-white"
              />
            ) : (
              <ProfileAvatar
                user={{
                  firstname,
                  lastname,
                  image_path: removeImage ? null : user.image_path,
                }}
                className="size-16 shrink-0 text-xl"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <label
                  htmlFor={imageInputId}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-md font-display text-xs font-semibold text-deep-primary focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-deep-primary ${busy ? "cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <Camera size={16} aria-hidden="true" />
                  Change photo
                  <input
                    ref={inputRef}
                    id={imageInputId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={selectImage}
                    aria-describedby={`${imageInputId}-help`}
                    className="sr-only"
                  />
                </label>
                {(image || (user.image_path && !removeImage)) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearImageSelection();
                      setRemoveImage(Boolean(user.image_path));
                      setError("");
                      setSuccess("");
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 font-display text-xs text-foreground/65"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>
              <p
                id={`${imageInputId}-help`}
                className="text-[11px] leading-5 text-foreground/60"
              >
                JPG, PNG, or WebP. Up to 5 MB.
              </p>
              {image && (
                <p className="mt-1 break-all text-[11px] leading-5 text-deep-primary">
                  {image.name}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block font-display text-xs font-medium">
              First name
              <input
                name="firstname"
                autoComplete="given-name"
                required
                maxLength={100}
                value={firstname}
                onChange={(event) => setFirstname(event.target.value)}
                className="field-input mt-2"
              />
            </label>
            <label className="block font-display text-xs font-medium">
              Last name
              <input
                name="lastname"
                autoComplete="family-name"
                required
                maxLength={100}
                value={lastname}
                onChange={(event) => setLastname(event.target.value)}
                className="field-input mt-2"
              />
            </label>
            <label className="block font-display text-xs font-medium sm:col-span-2">
              Username
              <input
                name="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={50}
                pattern={"[A-Za-z0-9][A-Za-z0-9._\\-]{2,49}"}
                title="Start with a letter or number. Use 3–50 letters, numbers, periods, underscores, or hyphens."
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose a username"
                className="field-input mt-2"
              />
              <span className="mt-2 block font-sans text-[11px] leading-5 text-foreground/60">
                Start with a letter or number. Use 3–50 letters, numbers,
                periods, underscores, or hyphens.
              </span>
            </label>
            <label className="block font-display text-xs font-medium sm:col-span-2">
              Email address
              <input
                type="email"
                autoComplete="email"
                readOnly
                value={user.email}
                className="field-input mt-2 bg-surface-muted/70 text-foreground/65"
                aria-describedby="profile-email-help"
              />
              <span
                id="profile-email-help"
                className="mt-2 block font-sans text-[11px] leading-5 text-foreground/60"
              >
                Your account email is used for sign-in and ticket delivery.
              </span>
            </label>
          </div>
        </fieldset>
        {error && (
          <p
            role="alert"
            className={`${feedbackError} mt-5 rounded-xl border p-4 text-xs leading-6`}
          >
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className={`${feedbackSuccess} mt-5 flex items-start gap-2 rounded-xl border p-4 text-xs leading-6`}
          >
            <Check size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            {success}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#e5e0d7] pt-5">
          <button
            type="submit"
            disabled={busy || !hasChanges}
            className="button-primary disabled:transform-none disabled:opacity-50"
          >
            {busy ? "Saving changes…" : "Save changes"}
          </button>
          <button
            type="button"
            disabled={busy || !hasChanges}
            onClick={reset}
            className="min-h-11 px-4 font-display text-xs font-medium text-foreground/65 disabled:opacity-40"
          >
            Cancel changes
          </button>
        </div>
      </form>
      <aside className={`${cardSurface} rounded-2xl p-5 sm:p-6`}>
        <span className="inline-flex size-10 items-center justify-center rounded-full bg-surface-muted text-deep-primary">
          <ShieldCheck size={20} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg">Account security</h2>
        <p className="mt-3 text-xs leading-6 text-foreground/65">
          Keep your account protected with a strong, unique password.
        </p>
        <Link
          to="/auth/forgot-password"
          className="mt-4 inline-flex min-h-11 items-center gap-2 font-display text-xs font-semibold text-deep-primary"
        >
          Reset your password
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </aside>
    </div>
  );
}
