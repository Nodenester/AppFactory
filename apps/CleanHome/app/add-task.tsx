import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";
import { useRooms } from "@/lib/useRooms";
import { FREQUENCIES } from "@/lib/types";

export default function AddTaskScreen() {
  const { roomId, roomName } = useLocalSearchParams<{ roomId: string; roomName: string }>();
  const { session } = useAuth();
  const { addTask } = useRooms(session?.user?.id);
  const [title, setTitle] = useState("");
  const [frequency, setFrequency] = useState("weekly");
  const [loading, setLoading] = useState(false);

  const handleAdd = async () => {
    if (!title.trim() || !roomId) return;
    setLoading(true);
    await addTask(roomId, title.trim(), frequency);
    router.back();
  };

  return (
    <Container>
      <View className="flex-1 pt-4">
        <Text className="text-2xl font-bold mb-1">Add Task</Text>
        <Text className="text-gray-500 mb-6">{roomName || "Room"}</Text>

        <TextInput
          className="border border-gray-200 rounded-xl px-4 py-3.5 text-base bg-gray-50 mb-4"
          placeholder="Task name (e.g. Wipe counters)"
          value={title}
          onChangeText={setTitle}
          autoFocus
        />

        <Text className="text-gray-500 text-sm mb-3">How often?</Text>
        <View className="flex-row flex-wrap gap-2 mb-8">
          {FREQUENCIES.map((freq) => (
            <TouchableOpacity
              key={freq.value}
              onPress={() => setFrequency(freq.value)}
              className={`rounded-xl px-4 py-2.5 ${
                frequency === freq.value ? "bg-blue-600" : "bg-gray-100"
              }`}
            >
              <Text
                className={`text-sm font-medium ${
                  frequency === freq.value ? "text-white" : "text-gray-700"
                }`}
              >
                {freq.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button title="Add Task" onPress={handleAdd} loading={loading} disabled={!title.trim()} />

        <TouchableOpacity onPress={() => router.back()} className="items-center mt-4 py-3">
          <Text className="text-gray-500">Cancel</Text>
        </TouchableOpacity>
      </View>
    </Container>
  );
}
