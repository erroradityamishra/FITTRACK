// Built-in exercise library shared by every user. Custom exercises are stored per user.
export const DEFAULT_EXERCISES = [
  { name: "Bench Press", muscle: "Chest", type: "Compound", eq: "Barbell", diff: "Intermediate" },
  { name: "Pull-ups", muscle: "Back", type: "Compound", eq: "Bodyweight", diff: "Intermediate" },
  { name: "Back Squat", muscle: "Legs", type: "Compound", eq: "Barbell", diff: "Advanced" },
  { name: "Deadlift", muscle: "Full Body", type: "Compound", eq: "Barbell", diff: "Advanced" },
  { name: "Overhead Press", muscle: "Shoulders", type: "Compound", eq: "Barbell", diff: "Intermediate" },
  { name: "Dumbbell Curl", muscle: "Biceps", type: "Isolation", eq: "Dumbbell", diff: "Beginner" },
  { name: "Tricep Pushdown", muscle: "Triceps", type: "Isolation", eq: "Cable", diff: "Beginner" },
  { name: "Leg Press", muscle: "Legs", type: "Compound", eq: "Machine", diff: "Beginner" },
  { name: "Romanian Deadlift", muscle: "Hamstrings", type: "Compound", eq: "Barbell", diff: "Intermediate" },
  { name: "Incline Bench Press", muscle: "Chest", type: "Compound", eq: "Barbell", diff: "Intermediate" },
  { name: "Lat Pulldown", muscle: "Back", type: "Compound", eq: "Cable", diff: "Beginner" },
  { name: "Face Pulls", muscle: "Shoulders", type: "Isolation", eq: "Cable", diff: "Beginner" },
  { name: "Bulgarian Split Squat", muscle: "Legs", type: "Compound", eq: "Dumbbell", diff: "Intermediate" },
  { name: "Cable Row", muscle: "Back", type: "Compound", eq: "Cable", diff: "Beginner" },
  { name: "Leg Curl", muscle: "Hamstrings", type: "Isolation", eq: "Machine", diff: "Beginner" },
  { name: "Calf Raises", muscle: "Calves", type: "Isolation", eq: "Machine", diff: "Beginner" },
].map((exercise, index) => ({ id: `lib-${index + 1}`, isDefault: true, ...exercise }));
