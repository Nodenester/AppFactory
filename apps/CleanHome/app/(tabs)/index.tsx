import { useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Container } from "@/components/Container";
import { useAuth } from "@/lib/useAuth";
import { useRooms } from "@/lib/useRooms";
import { router, useFocusEffect } from "expo-router";
import type { Task } from "@/lib/types";

function isOverdue(task: Task) {
  if (!task.next_due) return false;
  return new Date(task.next_due) <= new Date();
}

function isDueToday(task: Task) {
  if (!task.next_due) return false;
  const due = new Date(task.next_due);
  const today = new Date();
  return due.toDateString() === today.toDateString();
}

export default function TodayScreen() {
  const { session, loading: authLoading } = useAuth();
  const { rooms, loading, refresh, markDone } = useRooms(session?.user?.id);

  // Re-fetch when screen gains focus (e.g. after adding tasks)
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  if (authLoading || loading) {
    return (
      <Container>
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-400 text-base">Loading...</Text>
        </View>
      </Container>
    );
  }

  if (!session) {
    return (
      <Container>
        <View className="flex-1 justify-center items-center gap-4">
          <Text className="text-4xl">🧹</Text>
          <Text className="text-2xl font-bold">CleanHome</Text>
          <Text className="text-gray-500 text-center text-base px-8">
            A simple cleaning schedule.{"\n"}No subscriptions. No ads.
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/login")}
            className="bg-blue-600 rounded-xl px-8 py-3.5 mt-4"
          >
            <Text className="text-white font-semibold text-base">Get Started</Text>
          </TouchableOpacity>
        </View>
      </Container>
    );
  }

  const allTasks = rooms.flatMap((room) =>
    room.tasks.map((task) => ({ ...task, roomName: room.name, roomIcon: room.icon }))
  );
  const overdueTasks = allTasks.filter(isOverdue);
  const todayTasks = allTasks.filter((t) => isDueToday(t) && !isOverdue(t));
  const dueTasks = [...overdueTasks, ...todayTasks];
  const totalTasks = allTasks.length;
  const doneTasks = allTasks.filter((t) => !isOverdue(t) && !isDueToday(t)).length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  if (totalTasks === 0) {
    return (
      <Container>
        <View className="flex-1 justify-center items-center gap-3">
          <Text className="text-4xl">🏠</Text>
          <Text className="text-xl font-bold">No tasks yet</Text>
          <Text className="text-gray-500 text-center">
            Go to the Rooms tab to add{"\n"}rooms and cleaning tasks.
          </Text>
        </View>
      </Container>
    );
  }

  return (
    <Container>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="pt-4 pb-6">
          <Text className="text-3xl font-bold">Today</Text>
          <Text className="text-gray-500 mt-1">
            {dueTasks.length === 0
              ? "All caught up! 🎉"
              : `${dueTasks.length} task${dueTasks.length === 1 ? "" : "s"} to do`}
          </Text>
        </View>

        <View className="bg-gray-100 rounded-full h-3 mb-6">
          <View className="bg-blue-600 rounded-full h-3" style={{ width: `${progress}%` }} />
        </View>

        {dueTasks.map((task) => (
          <TouchableOpacity
            key={task.id}
            onPress={() => markDone(task.id)}
            className="flex-row items-center bg-white border border-gray-100 rounded-xl px-4 py-3.5 mb-2"
          >
            <View className="w-7 h-7 rounded-full border-2 border-blue-600 items-center justify-center mr-3" />
            <View className="flex-1">
              <Text className="text-base font-medium">{task.title}</Text>
              <Text className="text-gray-400 text-sm">
                {task.roomIcon} {task.roomName} · {task.frequency}
              </Text>
            </View>
            {isOverdue(task) && (
              <View className="bg-red-50 rounded-lg px-2 py-1">
                <Text className="text-red-500 text-xs font-medium">Overdue</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}

        {dueTasks.length === 0 && (
          <View className="items-center py-8">
            <Text className="text-5xl mb-3">✨</Text>
            <Text className="text-lg font-semibold">All clean!</Text>
            <Text className="text-gray-400 text-center mt-1">{progress}% of tasks up to date</Text>
          </View>
        )}
      </ScrollView>
    </Container>
  );
}
