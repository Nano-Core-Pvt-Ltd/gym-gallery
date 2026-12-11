import { addDays, todayStr, weekKey, weekLabel, weekStartOf } from "@/lib/date";
import { getBodyPhotos, getDailyMealCounts, getMealsByDate, getTotals } from "@/lib/db";
import { isAuthenticated, unauthorized } from "@/lib/server-auth";
import type { MealType, Summary } from "@/lib/types";

export async function GET() {
  if (!(await isAuthenticated())) return unauthorized();

  const today = todayStr();
  const todaysMeals = getMealsByDate(today);
  const counts = getDailyMealCounts(60);
  const countByDate = new Map(counts.map((entry) => [entry.date, entry.count]));

  // Consecutive days (ending today or yesterday) with at least one logged meal.
  let streak = 0;
  let cursor = countByDate.has(today) ? today : addDays(today, -1);
  while ((countByDate.get(cursor) ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  const weekStart = weekStartOf(today);
  const currentWeekKey = weekKey(today);
  const photos = getBodyPhotos();

  const mealsToday = {
    breakfast: todaysMeals.some((meal) => meal.type === "breakfast"),
    lunch: todaysMeals.some((meal) => meal.type === "lunch"),
    dinner: todaysMeals.some((meal) => meal.type === "dinner"),
  } satisfies Record<MealType, boolean>;

  const summary: Summary = {
    today,
    mealsToday,
    weekStart,
    weekKey: currentWeekKey,
    weekLabel: weekLabel(weekStart),
    bodyThisWeek: photos.filter((photo) => photo.week_key === currentWeekKey).length,
    streak,
    totals: getTotals(),
    last7: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6);
      return { date, count: countByDate.get(date) ?? 0 };
    }),
  };

  return Response.json(summary);
}
