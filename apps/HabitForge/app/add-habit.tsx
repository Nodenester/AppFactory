import React, { useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Check } from "lucide-react-native";
import { Container } from "@/components/Container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FadeIn, ScalePress, Celebrate } from "@/components/Animated";

const EMOJIS = [
  "🎯", "💪", "📚", "🏃", "🧘", "💧", "🍎", "😴", "✍️", "🎨",
  "🎵", "🌱", "💻", "📝", "🧠", "❤️", "⭐", "🔥", "💎", "🌟",
];

const COLORS = [
  { name: "Blue", value: "#3b82f6" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Orange", value: "#f97316" },
  { name: "Green", value: "#22c55e" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Red", value: "#ef4444" },
  { name: "Yellow", value: "#eab308" },
];

export default function AddHabitScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJIS[0]);
  const [selectedColor, setSelectedColor] = useState(COLORS[0].value);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState("09");
  const [reminderMinute, setReminderMinute] = useState("00");

  const handleSave = () => {
    if (!name.trim()) return;

    // TODO: Save to Supabase
    console.log("Saving habit:", {
      name,
      emoji: selectedEmoji,
      color: selectedColor,
      reminderEnabled,
      reminderTime: reminderEnabled
        ? `${reminderHour}:${reminderMinute}`
        : null,
    });

    router.back();
  };

  return (
    <Container>
      <FadeIn className="pt-4">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <ScalePress onPress={() => router.back()}>
            <View className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
              <ArrowLeft size={20} color="#374151" />
            </View>
          </ScalePress>
          <Text className="text-lg font-semibold text-gray-900">
            New Habit
          </Text>
          <View className="w-10" />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Habit name */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Habit name
              </Text>
              <Input
                placeholder="e.g., Morning meditation"
                value={name}
                onChangeText={setName}
                className="text-base"
              />
            </CardContent>
          </Card>

          {/* Emoji picker */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <Text className="text-sm font-medium text-gray-700 mb-3">
                Choose an emoji
              </Text>
              <View className="flex-row flex-wrap gap-3">
                {EMOJIS.map((emoji) => (
                  <ScalePress key={emoji} onPress={() => setSelectedEmoji(emoji)}>
                    <View
                      className={`w-12 h-12 rounded-xl items-center justify-center ${
                        selectedEmoji === emoji
                          ? "bg-blue-100 border-2 border-blue-500"
                          : "bg-gray-50 border-2 border-transparent"
                      }`}
                    >
                      <Text className="text-2xl">{emoji}</Text>
                      {selectedEmoji === emoji && (
                        <View className="absolute -top-1 -right-1">
                          <Celebrate delay={100}>
                            <View className="w-5 h-5 bg-blue-500 rounded-full items-center justify-center">
                              <Check size={10} color="white" />
                            </View>
                          </Celebrate>
                        </View>
                      )}
                    </View>
                  </ScalePress>
                ))}
              </View>
            </CardContent>
          </Card>

          {/* Color picker */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <Text className="text-sm font-medium text-gray-700 mb-3">
                Choose a color
              </Text>
              <View className="flex-row flex-wrap gap-3">
                {COLORS.map((color) => (
                  <ScalePress
                    key={color.value}
                    onPress={() => setSelectedColor(color.value)}
                  >
                    <View
                      className={`w-10 h-10 rounded-full ${
                        selectedColor === color.value
                          ? "ring-2 ring-offset-2 ring-gray-300"
                          : ""
                      }`}
                      style={{ backgroundColor: color.value }}
                    >
                      {selectedColor === color.value && (
                        <Celebrate delay={100}>
                          <View className="flex-1 items-center justify-center">
                            <Check size={16} color="white" />
                          </View>
                        </Celebrate>
                      )}
                    </View>
                  </ScalePress>
                ))}
              </View>
            </CardContent>
          </Card>

          {/* Reminder */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-sm font-medium text-gray-700">
                  Daily reminder
                </Text>
                <ScalePress onPress={() => setReminderEnabled(!reminderEnabled)}>
                  <View
                    className={`w-12 h-7 rounded-full p-1 ${
                      reminderEnabled ? "bg-blue-500" : "bg-gray-200"
                    }`}
                  >
                    <View
                      className={`w-5 h-5 rounded-full bg-white shadow ${
                        reminderEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </View>
                </ScalePress>
              </View>

              {reminderEnabled && (
                <FadeIn>
                  <View className="flex-row items-center gap-2 mt-3 p-3 bg-gray-50 rounded-lg">
                    <View className="flex-1">
                      <Text className="text-xs text-gray-500 mb-1">Hour</Text>
                      <Input
                        value={reminderHour}
                        onChangeText={setReminderHour}
                        maxLength={2}
                        keyboardType="number-pad"
                        className="text-center"
                      />
                    </View>
                    <Text className="text-2xl text-gray-400">:</Text>
                    <View className="flex-1">
                      <Text className="text-xs text-gray-500 mb-1">Minute</Text>
                      <Input
                        value={reminderMinute}
                        onChangeText={setReminderMinute}
                        maxLength={2}
                        keyboardType="number-pad"
                        className="text-center"
                      />
                    </View>
                    <Badge variant="secondary" className="bg-blue-50 ml-2">
                      <Text className="text-xs">24h format</Text>
                    </Badge>
                  </View>
                </FadeIn>
              )}
            </CardContent>
          </Card>

          {/* Tips */}
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <View className="flex-row gap-3">
                <Text className="text-2xl">💡</Text>
                <View className="flex-1">
                  <Text className="text-sm font-medium text-blue-900 mb-1">
                    Pro tip
                  </Text>
                  <Text className="text-sm text-blue-700 leading-5">
                    Start small! "Read 5 minutes" is easier than "Read 1 hour."
                    You can always increase the goal later.
                  </Text>
                </View>
              </View>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card className="mb-6">
            <CardContent className="pt-4">
              <Text className="text-xs text-gray-500 mb-2">Preview</Text>
              <ScalePress>
                <View
                  className="p-4 rounded-xl border-2 border-dashed border-gray-200 items-center"
                  style={{ backgroundColor: selectedColor + "10" }}
                >
                  <Text className="text-4xl mb-2">{selectedEmoji}</Text>
                  <Text className="text-lg font-semibold text-gray-900">
                    {name || "Your habit name"}
                  </Text>
                  {reminderEnabled && (
                    <View className="flex-row items-center gap-1 mt-2">
                      <Text className="text-xs text-gray-600">
                        🔔 Reminder at {reminderHour}:{reminderMinute}
                      </Text>
                    </View>
                  )}
                </View>
              </ScalePress>
            </CardContent>
          </Card>

          {/* Save button */}
          <Button
            onPress={handleSave}
            disabled={!name.trim()}
            className="mb-8"
          >
            <Text className="text-white font-semibold">Create Habit</Text>
          </Button>
        </ScrollView>
      </FadeIn>
    </Container>
  );
}
