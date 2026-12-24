import { addDays } from "./time.js";

export function parseWeight(value) {
  const n = Number.parseFloat(String(value));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseReps(value) {
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Epley formula for estimated one-rep max.
export function estimate1RM(weight, reps) {
  return weight * (1 + reps / 30);
}

export function workoutVolume(workout) {
  let volume = 0;
  for (const exercise of workout.exercises ?? []) {
    for (const set of exercise.sets ?? []) {
      if (set.done) volume += parseWeight(set.weight) * parseReps(set.reps);
    }
  }
  return volume;
}

export function currentStreak(days, today) {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (set.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function longestStreak(days) {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let previous = null;
  for (const day of sorted) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export function levelFromPoints(points) {
  return Math.floor((points || 0) / 1000) + 1;
}

// Totals and recent-window figures used by the dashboard, progress and achievements.
export function summarizeWorkouts(workouts, today) {
  const weekStart = addDays(today, -6);
  const monthStart = addDays(today, -29);
  const days = workouts.map(workout => workout.day);

  const weekly = workouts.filter(workout => workout.day >= weekStart && workout.day <= today);
  const monthly = workouts.filter(workout => workout.day >= monthStart && workout.day <= today);
  const sum = (items, pick) => items.reduce((total, item) => total + pick(item), 0);

  return {
    totalWorkouts: workouts.length,
    weeklyWorkouts: weekly.length,
    monthlyWorkouts: monthly.length,
    weeklyCalories: sum(weekly, workout => workout.calories || 0),
    totalCalories: sum(workouts, workout => workout.calories || 0),
    totalMinutes: sum(workouts, workout => workout.duration || 0),
    totalVolume: Math.round(sum(workouts, workoutVolume)),
    averageSessionMinutes: workouts.length ? Math.round(sum(workouts, workout => workout.duration || 0) / workouts.length) : 0,
    streak: currentStreak(days, today),
    longestStreak: longestStreak(days),
    activeDaysThisWeek: new Set(weekly.map(workout => workout.day)).size,
  };
}

// Best completed weight per exercise name across the given workouts.
export function bestWeightByExercise(workouts) {
  const best = new Map();
  for (const workout of workouts) {
    for (const exercise of workout.exercises ?? []) {
      for (const set of exercise.sets ?? []) {
        if (!set.done) continue;
        const weight = parseWeight(set.weight);
        if (weight > (best.get(exercise.name) ?? 0)) best.set(exercise.name, weight);
      }
    }
  }
  return best;
}
