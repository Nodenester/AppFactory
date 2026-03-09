import { useState, useEffect } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import { useAuth } from "./useAuth";

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  emoji: string;
  color: string;
  reminder_enabled: boolean;
  reminder_time: string | null;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  user_id: string;
  completed_at: string;
}

export function useHabits() {
  const { session } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseConfigured || !session) {
      setLoading(false);
      return;
    }

    loadHabits();

    // Subscribe to habit changes
    const channel = supabase
      .channel("habits")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "habits" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setHabits((prev) => [...prev, payload.new as Habit]);
          } else if (payload.eventType === "UPDATE") {
            setHabits((prev) =>
              prev.map((h) =>
                h.id === payload.new.id ? (payload.new as Habit) : h
              )
            );
          } else if (payload.eventType === "DELETE") {
            setHabits((prev) => prev.filter((h) => h.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session]);

  const loadHabits = async () => {
    if (!session) return;

    try {
      const { data, error } = await supabase
        .from("habits")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHabits(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createHabit = async (
    habit: Omit<Habit, "id" | "user_id" | "created_at">
  ) => {
    if (!session) throw new Error("Not authenticated");

    const { data, error } = await supabase
      .from("habits")
      .insert({ ...habit, user_id: session.user.id })
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const updateHabit = async (id: string, updates: Partial<Habit>) => {
    const { data, error } = await supabase
      .from("habits")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const deleteHabit = async (id: string) => {
    const { error } = await supabase.from("habits").delete().eq("id", id);
    if (error) throw error;
  };

  return {
    habits,
    loading,
    error,
    createHabit,
    updateHabit,
    deleteHabit,
    reload: loadHabits,
  };
}

export function useHabitCompletions() {
  const { session } = useAuth();
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabaseConfigured || !session) {
      setLoading(false);
      return;
    }

    loadCompletions();
  }, [session]);

  const loadCompletions = async (habitId?: string) => {
    if (!session) return;

    let query = supabase
      .from("habit_completions")
      .select("*")
      .eq("user_id", session.user.id)
      .order("completed_at", { ascending: false });

    if (habitId) {
      query = query.eq("habit_id", habitId);
    }

    const { data, error } = await query;
    if (!error) {
      setCompletions(data || []);
    }
    setLoading(false);
  };

  const completeHabit = async (habitId: string) => {
    if (!session) throw new Error("Not authenticated");

    const { data, error } = await supabase
      .from("habit_completions")
      .insert({
        habit_id: habitId,
        user_id: session.user.id,
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    // Update local state
    setCompletions((prev) => [...prev, data]);
    return data;
  };

  const undoCompletion = async (completionId: string) => {
    const { error } = await supabase
      .from("habit_completions")
      .delete()
      .eq("id", completionId);

    if (error) throw error;

    setCompletions((prev) => prev.filter((c) => c.id !== completionId));
  };

  const isCompletedToday = (habitId: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return completions.some(
      (c) =>
        c.habit_id === habitId &&
        new Date(c.completed_at) >= today
    );
  };

  const getStreak = (habitId: string) => {
    const habitCompletions = completions
      .filter((c) => c.habit_id === habitId)
      .sort((a, b) =>
        new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
      );

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const completion of habitCompletions) {
      const completionDate = new Date(completion.completed_at);
      completionDate.setHours(0, 0, 0, 0);

      const diffDays = Math.floor(
        (currentDate.getTime() - completionDate.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (diffDays === 0) {
        streak++;
      } else if (diffDays === 1) {
        streak++;
        currentDate = completionDate;
      } else {
        break;
      }
    }

    return streak;
  };

  return {
    completions,
    loading,
    completeHabit,
    undoCompletion,
    isCompletedToday,
    getStreak,
    reload: loadCompletions,
  };
}
