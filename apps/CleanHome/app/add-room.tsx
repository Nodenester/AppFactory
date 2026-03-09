import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { router } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";
import { useRooms } from "@/lib/useRooms";
import { ROOM_ICONS, DEFAULT_TASKS } from "@/lib/types";

export default function AddRoomScreen() {
  const { session } = useAuth();
  const { addRoom, addTask } = useRooms(session?.user?.id);
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("🏠");
  const [loading, setLoading] = useState(false);

  const presets = Object.entries(ROOM_ICONS);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setLoading(true);

    const result = await addRoom(name.trim(), selectedIcon);
    if (result?.error) {
      setLoading(false);
      return;
    }

    // If it's a known room type, add default tasks
    const defaults = DEFAULT_TASKS[name.trim()];
    if (defaults) {
      // We need the room ID — fetch rooms again
      // For now, router.back() and user adds tasks manually
    }

    router.back();
  };

  const handlePreset = (presetName: string, icon: string) => {
    setName(presetName);
    setSelectedIcon(icon);
  };

  return (
    <Container>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="pt-4 pb-6">
          <Text className="text-2xl font-bold">Add Room</Text>
        </View>

        {/* Presets */}
        <Text className="text-gray-500 text-sm mb-3">Quick add</Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {presets.map(([presetName, icon]) => (
            <TouchableOpacity
              key={presetName}
              onPress={() => handlePreset(presetName, icon)}
              className={`flex-row items-center rounded-xl px-4 py-2.5 ${
                name === presetName ? "bg-blue-600" : "bg-gray-100"
              }`}
            >
              <Text className="mr-1.5">{icon}</Text>
              <Text
                className={`text-sm font-medium ${
                  name === presetName ? "text-white" : "text-gray-700"
                }`}
              >
                {presetName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Custom name */}
        <Text className="text-gray-500 text-sm mb-2">Or type a name</Text>
        <TextInput
          className="border border-gray-200 rounded-xl px-4 py-3.5 text-base bg-gray-50 mb-6"
          placeholder="Room name"
          value={name}
          onChangeText={setName}
        />

        <Button title="Add Room" onPress={handleAdd} loading={loading} disabled={!name.trim()} />

        <TouchableOpacity onPress={() => router.back()} className="items-center mt-4 py-3">
          <Text className="text-gray-500">Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </Container>
  );
}
