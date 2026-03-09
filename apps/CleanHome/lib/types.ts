export type Room = {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  sort_order: number;
  created_at: string;
};

export type Task = {
  id: string;
  user_id: string;
  room_id: string;
  title: string;
  frequency: "daily" | "weekly" | "biweekly" | "monthly";
  last_done: string | null;
  next_due: string;
  created_at: string;
};

export type RoomWithTasks = Room & { tasks: Task[] };

export const ROOM_ICONS: Record<string, string> = {
  Kitchen: "🍳",
  Bathroom: "🚿",
  Bedroom: "🛏️",
  "Living Room": "🛋️",
  Office: "💻",
  Garage: "🚗",
  Laundry: "👕",
  Garden: "🌱",
};

export const FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every 2 weeks" },
  { value: "monthly", label: "Monthly" },
] as const;

export const DEFAULT_TASKS: Record<string, { title: string; frequency: string }[]> = {
  Kitchen: [
    { title: "Wipe counters", frequency: "daily" },
    { title: "Clean dishes", frequency: "daily" },
    { title: "Mop floor", frequency: "weekly" },
    { title: "Clean fridge", frequency: "monthly" },
  ],
  Bathroom: [
    { title: "Clean toilet", frequency: "weekly" },
    { title: "Scrub shower", frequency: "weekly" },
    { title: "Clean mirror", frequency: "weekly" },
    { title: "Wash towels", frequency: "weekly" },
  ],
  Bedroom: [
    { title: "Make bed", frequency: "daily" },
    { title: "Vacuum floor", frequency: "weekly" },
    { title: "Wash sheets", frequency: "biweekly" },
    { title: "Dust surfaces", frequency: "biweekly" },
  ],
  "Living Room": [
    { title: "Vacuum", frequency: "weekly" },
    { title: "Dust surfaces", frequency: "weekly" },
    { title: "Clean windows", frequency: "monthly" },
  ],
};
