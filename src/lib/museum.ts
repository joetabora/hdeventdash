import type { Event, EventTrack } from "@/types/database";
import { normalizeLocationKey } from "@/lib/location-key";

export const MUSEUM_CAMPUS_NAME = "Harley-Davidson Museum";
export const MUSEUM_PRODUCT_NAME = "1903 Events";

export const MUSEUM_SPACES: { key: string; label: string; note: string }[] = [
  { key: "garage", label: "Garage", note: "Main hall for festivals, demos, and large receptions" },
  { key: "rumble", label: "Rumble", note: "Engine-room energy for bike nights and activations" },
  { key: "motor_bar_restaurant", label: "Motor Bar & Restaurant", note: "Dining and hosted meals" },
  { key: "1903_bridge_patio", label: "1903 Bridge / Patio", note: "Outdoor ceremonies and client receptions" },
  { key: "bolt", label: "Bolt", note: "Intimate meetings and sponsor briefings" },
  { key: "peace", label: "Peace", note: "Quiet gatherings and small dinners" },
  { key: "potato", label: "Potato", note: "Flexible social space" },
  { key: "experience_gallery", label: "Experience Gallery", note: "Guest experience and brand storytelling" },
];

export function trackOf(event: Pick<Event, "event_track">): EventTrack {
  return event.event_track === "private" ? "private" : "public";
}

export function trackLabel(track: EventTrack): string {
  return track === "private" ? "Private / 1903" : "Public / Consumer";
}

export function spaceForLocation(location: string | null | undefined): (typeof MUSEUM_SPACES)[number] | null {
  const key = normalizeLocationKey(location ?? "");
  if (!key) return null;
  return (
    MUSEUM_SPACES.find((space) => space.key === key) ??
    MUSEUM_SPACES.find((space) => key.includes(space.key) || space.key.includes(key)) ??
    null
  );
}
