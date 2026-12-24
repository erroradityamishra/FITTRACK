/* ─────────────────────────────────────────────────────────────────────────────
   TYPES (mirror the JSON the backend returns)
───────────────────────────────────────────────────────────────────────────── */
export type Goals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  weeklyWorkouts: number;
  weeklyBurnKcal: number;
};

export type Preferences = {
  notifications: boolean;
  streakAlerts: boolean;
  sounds: boolean;
  publicProfile: boolean;
  leaderboard: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  username: string;
  heightCm: number | null;
  goal: string;
  targetWeight: number | null;
  level: number;
  points: number;
  streak: number;
  goals: Goals;
  preferences: Preferences;
  createdAt?: string;
};

export type SetRow = { weight: string; reps: string; done: boolean };

export type WorkoutExercise = { name: string; muscle: string; sets: SetRow[] };

export type Workout = {
  id: string;
  name: string;
  day: string;
  date: string;
  duration: number;
  calories: number;
  completedSets: number;
  totalSets: number;
  prs: string[];
  volume: number;
  exercises: WorkoutExercise[];
};

export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  type: string;
  eq: string;
  diff: string;
  isDefault?: boolean;
};

export type WeightPoint = { date: string; weight: number };

export type Measurement = {
  id: string;
  date: string;
  chest?: number;
  waist?: number;
  hips?: number;
  thighs?: number;
  arms?: number;
  calves?: number;
};

export type Stats = {
  totalWorkouts: number;
  weeklyWorkouts: number;
  monthlyWorkouts: number;
  weeklyCalories: number;
  totalCalories: number;
  totalMinutes: number;
  totalVolume: number;
  averageSessionMinutes: number;
  streak: number;
  longestStreak: number;
  activeDaysThisWeek: number;
};

export type DashboardData = {
  today: string;
  profile: User;
  stats: Stats;
  weights: WeightPoint[];
  workouts: Workout[];
  weeklyActivity: { day: string; label: string; workouts: number; calories: number }[];
  goalProgress: { start: number; current: number; target: number; remaining: number; percent: number } | null;
  firstMeasurement: Measurement | null;
  latestMeasurement: Measurement | null;
};

export type ProgressData = {
  today: string;
  trackingSince: string | null;
  totalSessions: number;
  weights: WeightPoint[];
  measurements: Measurement[];
  monthlyFrequency: { month: string; sessions: number }[];
  strength: { name: string; sessions: number; series: { month: string; value: number }[]; gain: number }[];
  prs: { exercise: string; weight: number; reps: number; day: string }[];
  muscleDistribution: { label: string; value: number }[];
};

export type FoodEntry = {
  id: string;
  date: string;
  name: string;
  meal: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  time: string;
};

export type NutritionDay = {
  date: string;
  entries: FoodEntry[];
  totals: { calories: number; protein: number; carbs: number; fat: number };
  water: { amountMl: number; targetMl: number };
  goals: Goals;
};

export type LeaderboardRow = {
  rank: number;
  id: string;
  name: string;
  username: string;
  initials: string;
  level: number;
  score: number;
  sessions: number;
  calories: number;
  streak: number;
  isMe: boolean;
};

export type LeaderboardData = {
  period: "weekly" | "monthly" | "alltime";
  from: string | null;
  to: string;
  entries: LeaderboardRow[];
  me: LeaderboardRow | null;
  hiddenFromBoard: boolean;
};

export type Badge = {
  id: string;
  icon: string;
  label: string;
  desc: string;
  category: string;
  color: string;
  earned: boolean;
  progress: number;
  target: number;
};

export type AchievementsData = { earned: number; total: number; badges: Badge[] };

export type SaveWorkoutResult = {
  workout: Workout;
  prs: string[];
  pointsEarned: number;
  points: number;
  level: number;
  streak: number;
};

/* ─────────────────────────────────────────────────────────────────────────────
   TOKEN + REQUEST HELPERS
───────────────────────────────────────────────────────────────────────────── */
const TOKEN_KEY = "fittrack_token";
export const SESSION_EXPIRED_EVENT = "fittrack:session-expired";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Local calendar date (YYYY-MM-DD) so "today" matches the user's clock, not UTC.
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function localTime(date: Date = new Date()): string {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the FitTrack server. Is it running?", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      setToken(null);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(data.error || "Something went wrong. Please try again.", response.status);
  }
  return data as T;
}

/* ─────────────────────────────────────────────────────────────────────────────
   AUTH
───────────────────────────────────────────────────────────────────────────── */
export async function signup(input: { name: string; email: string; password: string }) {
  const data = await request<{ token: string; user: User }>("/auth/signup", { method: "POST", body: input });
  setToken(data.token);
  return data.user;
}

export async function login(input: { email: string; password: string }) {
  const data = await request<{ token: string; user: User }>("/auth/login", { method: "POST", body: input });
  setToken(data.token);
  return data.user;
}

export function logout() {
  setToken(null);
}

export async function getMe(): Promise<User> {
  return (await request<{ user: User }>("/auth/me")).user;
}

export function changePassword(currentPassword: string, newPassword: string) {
  return request<{ ok: true }>("/auth/password", { method: "PATCH", body: { currentPassword, newPassword } });
}

export async function deleteAccount(password: string) {
  await request<{ ok: true }>("/auth/account", { method: "DELETE", body: { password } });
  setToken(null);
}

/* ─────────────────────────────────────────────────────────────────────────────
   DASHBOARD, PROFILE, SETTINGS
───────────────────────────────────────────────────────────────────────────── */
export function getDashboard(today = localDay()) {
  return request<DashboardData>(`/dashboard?today=${today}`);
}

export function updateProfile(input: Partial<Pick<User, "name" | "email" | "username" | "heightCm" | "goal" | "targetWeight">>) {
  return request<User>("/dashboard/profile", { method: "PATCH", body: input });
}

export function updateGoals(input: Partial<Goals>) {
  return request<User>("/dashboard/goals", { method: "PATCH", body: input });
}

export function updatePreferences(input: Partial<Preferences>) {
  return request<User>("/dashboard/preferences", { method: "PATCH", body: input });
}

export async function exportData() {
  const token = getToken();
  const response = await fetch("/api/dashboard/export", { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new ApiError("Could not export your data.", response.status);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fittrack-export-${localDay()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/* ─────────────────────────────────────────────────────────────────────────────
   PROGRESS, WORKOUTS, MEASUREMENTS
───────────────────────────────────────────────────────────────────────────── */
export function getProgress(today = localDay()) {
  return request<ProgressData>(`/progress?today=${today}`);
}

export function logWeight(weight: number, date = localDay()) {
  return request<WeightPoint>("/progress/weight", { method: "POST", body: { weight, date } });
}

export function saveWorkout(input: {
  name: string;
  duration: number;
  calories: number;
  exercises: WorkoutExercise[];
}) {
  return request<SaveWorkoutResult>("/progress/workouts", {
    method: "POST",
    body: { ...input, day: localDay(), date: new Date().toISOString() },
  });
}

export function logMeasurement(input: Partial<Record<"chest" | "waist" | "hips" | "thighs" | "arms" | "calves", number>>) {
  return request<Measurement>("/progress/measurements", { method: "POST", body: { ...input, date: localDay() } });
}

/* ─────────────────────────────────────────────────────────────────────────────
   EXERCISES
───────────────────────────────────────────────────────────────────────────── */
export function getExercises() {
  return request<Exercise[]>("/exercises");
}

export function createExercise(exercise: Omit<Exercise, "id" | "isDefault">) {
  return request<Exercise>("/exercises", { method: "POST", body: exercise });
}

/* ─────────────────────────────────────────────────────────────────────────────
   NUTRITION
───────────────────────────────────────────────────────────────────────────── */
export function getNutrition(date = localDay()) {
  return request<NutritionDay>(`/nutrition?date=${date}`);
}

export function addFood(input: {
  name: string;
  meal: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}) {
  return request<FoodEntry>("/nutrition", {
    method: "POST",
    body: { ...input, date: localDay(), time: localTime() },
  });
}

export function deleteFood(id: string) {
  return request<{ ok: true }>(`/nutrition/${id}`, { method: "DELETE" });
}

export function addWater(amountMl: number, date = localDay()) {
  return request<{ date: string; amountMl: number; targetMl: number }>("/nutrition/water", {
    method: "POST",
    body: { amountMl, date },
  });
}

export function getNutritionHistory(days = 7, today = localDay()) {
  return request<{ date: string; label: string; calories: number; protein: number }[]>(
    `/nutrition/history?days=${days}&today=${today}`,
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   LEADERBOARD + ACHIEVEMENTS
───────────────────────────────────────────────────────────────────────────── */
export function getLeaderboard(period: LeaderboardData["period"], today = localDay()) {
  return request<LeaderboardData>(`/leaderboard?period=${period}&today=${today}`);
}

export function getAchievements(today = localDay()) {
  return request<AchievementsData>(`/achievements?today=${today}`);
}
