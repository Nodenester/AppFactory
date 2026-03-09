import React, { useState, useEffect } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Plus, Flame, CheckCircle2, Circle, Trash2 } from "lucide-react-native";
import { Container } from "@/components/Container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FadeIn, StaggerItem, ScalePress, Celebrate } from "@/components/Animated";
import { CountUp } from "@/components/CountUp";
import { Skeleton, SkeletonCard } from "@/components/Skeleton";
import { EmptyState } from "@/components/EmptyState";

// Mock data for now (will connect to Supabase later)
const MOCK_HABITS = [
  {
    id: "1",
    name: "Meditate 10 minutes",
    emoji: "🧘",
    color: "#8b5cf6",
    currentStreak: 5,
    totalDays: 12,
    completedToday: false,
  },
  {
    id: "2",
    name: "Drink 8 glasses of water",
    emoji: "💧",
    color: "#3b82f6",
    currentStreak: 3,
    totalDays: 8,
    completedToday: true,
  },
  {
    id: "3",
    name: "Read 30 minutes",
    emoji: "📚",
    color: "#f59e0b",
    currentStreak: 7,
    totalDays: 14,
    completedToday: false,
  },
];

// Generate 21-day progress for a habit
function generate21DayProgress(startDate: Date): boolean[] {
  const progress: boolean[] = [];
  for (let i = 0; i < 21; i++) {
    const dayDate = new Date(startDate);
    dayDate.setDate(dayDate.getDate() - (20 - i));
    // Random completion for demo
    progress.push(Math.random() > 0.3);
  }
  return progress;
}

function DayBox({ completed, dayNumber }: { completed: boolean; dayNumber: number }) {
  return (
    <ScalePress scaleTo={0.9}>
      <View
        className={`w-6 h-6 rounded flex items-center justify-center ${
          completed ? "bg-blue-500" : "bg-gray-200"
        }`}
      >
        {completed && <CheckCircle2 size={12} color="white" />}
      </View>
    </ScalePress>
  );
}

function HabitCard({ habit, index, onToggle, onDelete }: {
  habit: typeof MOCK_HABITS[0];
  index: number;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const progress = generate21DayProgress(new Date());
  const completedDays = progress.filter((p) => p).length;

  return (
    <StaggerItem index={index} key={habit.id}>
      <ScalePress onPress={() => {}}>
        <Card className="mb-3 overflow-hidden">
          <CardContent className="p-4">
            <View className="flex flex-row items-start justify-between mb-3">
              <View className="flex-1">
                <View className="flex flex-row items-center gap-2 mb-1">
                  <Text className="text-2xl">{habit.emoji}</Text>
                  <Text className="text-lg font-semibold text-gray-900">
                    {habit.name}
                  </Text>
                </View>
                <View className="flex flex-row items-center gap-3">
                  <View className="flex flex-row items-center gap-1">
                    <Flame size={14} color={habit.color} />
                    <CountUp
                      to={habit.currentStreak}
                      suffix=" day streak"
                      className="text-sm text-gray-600"
                    />
                  </View>
                  <Badge variant="secondary" className="bg-blue-50">
                    <CountUp to={completedDays} suffix="/21" className="text-xs" />
                  </Badge>
                </View>
              </View>
              <ScalePress onPress={() => onToggle(habit.id)}>
                <View
                  style={{ backgroundColor: habit.color + "20" }}
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                >
                  {habit.completedToday ? (
                    <Celebrate>
                      <CheckCircle2 size={24} color={habit.color} />
                    </Celebrate>
                  ) : (
                    <Circle size={24} color={habit.color} />
                  )}
                </View>
              </ScalePress>
            </View>

            {/* 21-day progress grid */}
            <View className="flex flex-wrap gap-1 mb-3">
              {progress.map((completed, i) => (
                <DayBox key={i} completed={completed} dayNumber={i + 1} />
              ))}
            </View>

            <View className="flex flex-row items-center justify-between pt-2 border-t border-gray-100">
              <Text className="text-xs text-gray-500">
                {habit.totalDays} total completions
              </Text>
              <ScalePress onPress={() => onDelete(habit.id)}>
                <View className="flex flex-row items-center gap-1">
                  <Trash2 size={14} color="#ef4444" />
                  <Text className="text-xs text-red-500">Delete</Text>
                </View>
              </ScalePress>
            </View>
          </CardContent>
        </Card>
      </ScalePress>
    </StaggerItem>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [habits, setHabits] = useState<typeof MOCK_HABITS>([]);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setHabits(MOCK_HABITS);
      setLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  const handleToggle = (id: string) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === id ? { ...h, completedToday: !h.completedToday } : h
      )
    );
  };

  const handleDelete = (id: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  const completedToday = habits.filter((h) => h.completedToday).length;
  const totalStreak = habits.reduce((sum, h) => sum + h.currentStreak, 0);

  if (loading) {
    return (
      <Container>
        <FadeIn className="pt-4">
          <Skeleton width={150} height={24} borderRadius={8} className="mb-4" />
          <Skeleton width="100%" height={60} borderRadius={12} className="mb-6" />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </FadeIn>
      </Container>
    );
  }

  if (habits.length === 0) {
    return (
      <Container>
        <EmptyState
          icon={<Flame size={48} color="#9ca3af" />}
          title="No habits yet"
          description="Start your 21-day journey by adding your first habit"
          actionLabel="Add Habit"
          onAction={() => router.push("/add-habit")}
        />
      </Container>
    );
  }

  return (
    <Container>
      <FadeIn className="pt-4">
        {/* Header */}
        <View className="flex flex-row items-center justify-between mb-6">
          <View>
            <Text className="text-2xl font-bold text-gray-900 mb-1">
              HabitForge
            </Text>
            <Text className="text-sm text-gray-500">
              Build better habits, one day at a time
            </Text>
          </View>
          <ScalePress onPress={() => router.push("/add-habit")}>
            <View className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
              <Plus size={24} color="white" />
            </View>
          </ScalePress>
        </View>

        {/* Stats card */}
        <Card className="bg-gradient-to-r from-blue-500 to-purple-500 border-none mb-6">
          <CardContent className="p-4">
            <View className="flex flex-row items-center justify-between">
              <View>
                <Text className="text-white/80 text-sm mb-1">Today's Progress</Text>
                <View className="flex flex-row items-baseline gap-1">
                  <CountUp
                    to={completedToday}
                    className="text-white text-4xl font-bold"
                  />
                  <Text className="text-white text-xl">/ {habits.length}</Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="text-white/80 text-sm mb-1">Total Streak</Text>
                <View className="flex flex-row items-baseline gap-1">
                  <Flame size={20} color="white" />
                  <CountUp to={totalStreak} className="text-white text-2xl font-bold" />
                </View>
              </View>
            </View>
          </CardContent>
        </Card>

        {/* Habits list */}
        <ScrollView showsVerticalScrollIndicator={false}>
          {habits.map((habit, index) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              index={index}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          ))}

          {/* Bottom spacing */}
          <View className="h-8" />
        </ScrollView>
      </FadeIn>
    </Container>
  );
}
