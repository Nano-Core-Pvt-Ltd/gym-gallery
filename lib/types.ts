export type MealType = "breakfast" | "lunch" | "dinner";

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner"];

export interface Meal {
  id: number;
  /** Calendar day the meal belongs to, `YYYY-MM-DD`. */
  date: string;
  type: MealType;
  /** Stored file name inside the uploads directory. */
  image: string;
  note: string | null;
  created_at: string;
}

export interface BodyPhoto {
  id: number;
  /** Calendar day the photo was taken, `YYYY-MM-DD`. */
  date: string;
  /** Monday of the ISO week the photo belongs to, `YYYY-MM-DD`. */
  week_start: string;
  /** ISO week identifier such as `2026-W49`. */
  week_key: string;
  weight: number | null;
  /** Optional pose tag used to pair photos across weeks. */
  pose: string | null;
  note: string | null;
  image: string;
  created_at: string;
}

export interface WeekGroup {
  week_key: string;
  week_start: string;
  label: string;
  photos: BodyPhoto[];
}

export interface Summary {
  today: string;
  mealsToday: Record<MealType, boolean>;
  weekStart: string;
  weekKey: string;
  weekLabel: string;
  bodyThisWeek: number;
  streak: number;
  totals: { meals: number; bodyPhotos: number; trackedDays: number };
  last7: { date: string; count: number }[];
}

/** Build a URL for an uploaded file served by the authenticated file route. */
export function imageUrl(name: string): string {
  return `/api/files/${name}`;
}

/** Group body photos into weeks, newest week first. */
export function groupByWeek(photos: BodyPhoto[], labeler: (weekStart: string) => string): WeekGroup[] {
  const groups = new Map<string, WeekGroup>();
  for (const photo of photos) {
    const existing = groups.get(photo.week_key);
    if (existing) {
      existing.photos.push(photo);
    } else {
      groups.set(photo.week_key, {
        week_key: photo.week_key,
        week_start: photo.week_start,
        label: labeler(photo.week_start),
        photos: [photo],
      });
    }
  }
  return [...groups.values()];
}
