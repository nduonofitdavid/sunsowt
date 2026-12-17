import { formatDate } from "./api";
import type { LiveEvent } from "./api";

export const eventResourceMaxAge = 30_000;

export interface EventCardData {
  resource: LiveEvent;
  id: string;
  href: string;
  title: string;
  description: string;
  imagePath: string;
  category: string;
  label: string;
  action: string;
}

export function toPastEventCard(event: LiveEvent): EventCardData {
  return {
    resource: event,
    id: event.id,
    href: `/events/${event.id}`,
    title: event.title,
    description: `${formatDate(event.start_date)} · ${event.location}`,
    imagePath: event.image_path,
    category: event.event_type,
    label: "Previous event",
    action: "View event",
  };
}

export function toPhotoLibraryCard(event: LiveEvent): EventCardData {
  const count = event.gallery_images.length;
  return {
    ...toPastEventCard(event),
    href: `/events/${event.id}/photos`,
    imagePath: event.gallery_images[0] || event.image_path,
    label: `${count} ${count === 1 ? "photo" : "photos"}`,
    action: "View photos",
  };
}

export interface EventNavigationState {
  event: LiveEvent;
  updatedAt: number;
  scope: number;
  revision: number;
}

export const dummyFeaturedArtists = ["Mavo", "Tenski", "Olamide", "Kolawole", "Peters", "Ebuka Snr"];