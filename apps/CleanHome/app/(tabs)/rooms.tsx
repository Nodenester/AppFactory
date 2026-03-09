import { useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, Platform } from "react-native";
import { Container } from "@/components/Container";
import { useAuth } from "@/lib/useAuth";
import { useRooms } from "@/lib/useRooms";
import { router, useFocusEffect } from "expo-router";
import { ROOM_ICONS } from "@/lib/types";

export default function RoomsScreen() {
  const { session } = useAuth();
  const { rooms, loading, refresh, markDone, deleteTask, deleteRoom } = useRooms(session?.user?.id);

  // Re-fetch when screen gains focus (e.g. after add-room modal closes)
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  if (!session) {
    return (
      <Container>
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-400">Sign in to manage rooms</Text>
        </View>
      </Container>
    );
  }

  const confirmDelete = (type: "room" | "task", id: string, name: string) => {
    if (Platform.OS === "web") {
      if (confirm(`Delete "${name}"?`)) {
        type === "room" ? deleteRoom(id) : deleteTask(id);
      }
    } else {
      Alert.alert("Delete", `Delete "${name}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => (type === "room" ? deleteRoom(id) : deleteTask(id)),
        },
      ]);
    }
  };

  return (
    <Container>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between pt-4 pb-4">
          <Text className="text-3xl font-bold">Rooms</Text>
          <TouchableOpacity
            onPress={() => router.push("/add-room")}
            className="bg-blue-600 rounded-full w-10 h-10 items-center justify-center"
          >
            <Text className="text-white text-2xl font-light leading-none">+</Text>
          </TouchableOpacity>
        </View>

        {rooms.length === 0 && !loading && (
          <View className="items-center py-12">
            <Text className="text-4xl mb-3">🏠</Text>
            <Text className="text-lg font-semibold mb-1">No rooms yet</Text>
            <Text className="text-gray-400 text-center">
              Tap + to add your first room
            </Text>
          </View>
        )}

        {rooms.map((room) => (
          <View key={room.id} className="mb-4">
            <TouchableOpacity
              onLongPress={() => confirmDelete("room", room.id, room.name)}
              className="flex-row items-center mb-2"
            >
              <Text className="text-2xl mr-2">{room.icon}</Text>
              <Text className="text-xl font-semibold">{room.name}</Text>
              <Text className="text-gray-400 text-sm ml-2">
                {room.tasks.length} task{room.tasks.length !== 1 ? "s" : ""}
              </Text>
            </TouchableOpacity>

            {room.tasks.map((task) => {
              const isOverdue = task.next_due && new Date(task.next_due) <= new Date();
              return (
                <TouchableOpacity
                  key={task.id}
                  onPress={() => markDone(task.id)}
                  onLongPress={() => confirmDelete("task", task.id, task.title)}
                  className={`flex-row items-center rounded-xl px-4 py-3 mb-1.5 ${
                    isOverdue ? "bg-red-50" : "bg-gray-50"
                  }`}
                >
                  <View
                    className={`w-6 h-6 rounded-full border-2 mr-3 ${
                      isOverdue ? "border-red-400" : "border-gray-300"
                    }`}
                  />
                  <Text className="flex-1 text-base">{task.title}</Text>
                  <Text className="text-gray-400 text-xs">{task.frequency}</Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              onPress={() => router.push({ pathname: "/add-task", params: { roomId: room.id, roomName: room.name } })}
              className="flex-row items-center px-4 py-2"
            >
              <Text className="text-blue-600 text-sm">+ Add task</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </Container>
  );
}
