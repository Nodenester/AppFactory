import { useEffect, useState, useCallback } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import type { Room, Task, RoomWithTasks } from "./types";

export function useRooms(userId: string | undefined) {
  const [rooms, setRooms] = useState<RoomWithTasks[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRooms = useCallback(async () => {
    if (!userId || !supabaseConfigured) {
      setLoading(false);
      return;
    }

    const { data: roomData } = await supabase
      .from("rooms")
      .select("*")
      .order("sort_order");

    const { data: taskData } = await supabase
      .from("tasks")
      .select("*")
      .order("next_due");

    const roomsWithTasks: RoomWithTasks[] = (roomData || []).map((room: Room) => ({
      ...room,
      tasks: (taskData || []).filter((t: Task) => t.room_id === room.id),
    }));

    setRooms(roomsWithTasks);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const addRoom = async (name: string, icon: string) => {
    if (!userId) return;
    const { error } = await supabase.from("rooms").insert({
      name,
      icon,
      user_id: userId,
      sort_order: rooms.length,
    });
    if (!error) await fetchRooms();
    return { error };
  };

  const addTask = async (roomId: string, title: string, frequency: string) => {
    if (!userId) return;
    const { error } = await supabase.from("tasks").insert({
      room_id: roomId,
      title,
      frequency,
      user_id: userId,
      next_due: new Date().toISOString(),
    });
    if (!error) await fetchRooms();
    return { error };
  };

  const markDone = async (taskId: string) => {
    const { error } = await supabase.rpc("mark_task_done", { task_id: taskId });
    if (!error) await fetchRooms();
    return { error };
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (!error) await fetchRooms();
    return { error };
  };

  const deleteRoom = async (roomId: string) => {
    const { error } = await supabase.from("rooms").delete().eq("id", roomId);
    if (!error) await fetchRooms();
    return { error };
  };

  return { rooms, loading, refresh: fetchRooms, addRoom, addTask, markDone, deleteTask, deleteRoom };
}
