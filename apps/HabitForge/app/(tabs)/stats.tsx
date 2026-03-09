import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Dimensions } from "react-native";
import { TrendingUp, Award, Calendar, Flame, Zap } from "lucide-react-native";
import { Container } from "@/components/Container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FadeIn, StaggerItem, ScalePress, Celebrate } from "@/components/Animated";
import { CountUp } from "@/components/CountUp";
import { Skeleton } from "@/components/Skeleton";

const { width } = Dimensions.get("window");

// Mock data
const MOCK_STATS = {
  totalHabits: 3,
  totalCompletions: 34,
  currentStreak: 7,
  longestStreak: 14,
  perfectDays: 5,
  weeklyProgress: [
    { day: "Mon", completed: 1, total: 3 },
    { day: "Tue", completed: 2, total: 3 },
    { day: "Wed", completed: 3, total: 3 },
    { day: "Thu", completed: 2, total: 3 },
    { day: "Fri", completed: 3, total: 3 },
    { day: "Sat", completed: 1, total: 3 },
    { day: "Sun", completed: 2, total: 3 },
  ],
  achievements: [
    { id: 1, name: "First Steps", description: "Complete 7 days", emoji: "🏆", unlocked: true },
    { id: 2, name: "On Fire", description: "10 day streak", emoji: "🔥", unlocked: true },
    { id: 3, name: "Perfect Day", description: "Complete all habits in a day", emoji: "⭐", unlocked: true },
    { id: 4, name: "Month Master", description: "30 day streak", emoji: "👑", unlocked: false },
    { id: 5, name: "Century Club", description: "100 completions", emoji: "💎", unlocked: false },
  ],
};

function WeekDayBar({ day, completed, total, index }: {
  day: string;
  completed: number;
  total: number;
  index: number;
}) {
  const percentage = (completed / total) * 100;
  const isToday = index === MOCK_STATS.weeklyProgress.length - 1;

  return (
    <StaggerItem index={index}>
      <View className="flex items-center gap-2">
        <Text className={`text-xs ${isToday ? "font-semibold text-blue-600" : "text-gray-500"}`}>
          {day}
        </Text>
        <View className="flex flex-col justify-end items-center gap-1" style={{ height: 80 }}>
          <Text className="text-xs font-medium text-gray-700">
            {completed}/{total}
          </Text>
          <ScalePress scaleTo={0.95}>
            <View
              className="w-8 rounded-t-lg flex items-end"
              style={{
                height: percentage * 0.7,
                backgroundColor: isToday ? "#3b82f6" : completed === total ? "#22c55e" : "#94a3b8",
              }}
            />
          </ScalePress>
        </View>
      </View>
    </StaggerItem>
  );
}

function AchievementCard({ achievement, index }: {
  achievement: typeof MOCK_STATS.achievements[0];
  index: number;
}) {
  return (
    <StaggerItem index={index} key={achievement.id}>
      <ScalePress>
        <Card
          className={`mb-3 ${achievement.unlocked ? "" : "opacity-50"}`}
        >
          <CardContent className="p-4">
            <View className="flex flex-row items-center gap-3">
              <View
                className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  achievement.unlocked ? "bg-gradient-to-br from-yellow-400 to-orange-500" : "bg-gray-200"
                }`}
              >
                <Text className="text-2xl">{achievement.emoji}</Text>
              </View>
              <View className="flex-1">
                <Text
                  className={`font-semibold ${
                    achievement.unlocked ? "text-gray-900" : "text-gray-500"
                  }`}
                >
                  {achievement.name}
                </Text>
                <Text
                  className={`text-sm ${
                    achievement.unlocked ? "text-gray-600" : "text-gray-400"
                  }`}
                >
                  {achievement.description}
                </Text>
              </View>
              {achievement.unlocked && (
                <Celebrate delay={index * 100}>
                  <CheckBadge />
                </Celebrate>
              )}
            </View>
          </CardContent>
        </Card>
      </ScalePress>
    </StaggerItem>
  );
}

function CheckBadge() {
  return (
    <View className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
      <Award size={16} color="white" />
    </View>
  );
}

function StatCard({ icon, label, value, suffix = "", color, delay }: {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  color: string;
  delay?: number;
}) {
  return (
    <StaggerItem>
      <ScalePress>
        <Card>
          <CardContent className="p-4 flex items-center">
            <View className="w-12 h-12 rounded-full flex items-center justify-center mb-2" style={{ backgroundColor: color + "20" }}>
              {icon}
            </View>
            <View className="flex flex-row items-baseline gap-1 mb-1">
              <CountUp
                to={value}
                suffix={suffix}
                className="text-2xl font-bold text-gray-900"
              />
            </View>
            <Text className="text-xs text-gray-500">{label}</Text>
          </CardContent>
        </Card>
      </ScalePress>
    </StaggerItem>
  );
}

export default function StatsScreen() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(MOCK_STATS);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <Container>
        <FadeIn className="pt-4">
          <Skeleton width={150} height={24} borderRadius={8} className="mb-6" />
          <View className="flex flex-col sm:flex-row sm:grid sm:grid-cols-2 gap-3 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} width="100%" height={100} borderRadius={12} />
            ))}
          </View>
          <Skeleton width={200} height={24} borderRadius={8} className="mb-4" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height={70} borderRadius={12} className="mb-3" />
          ))}
        </FadeIn>
      </Container>
    );
  }

  return (
    <Container>
      <FadeIn className="pt-4">
        {/* Header */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-900 mb-1">
            Statistics
          </Text>
          <Text className="text-sm text-gray-500">
            Track your progress and achievements
          </Text>
        </View>

        {/* Quick stats grid */}
        <View className="grid grid-cols-2 gap-3 mb-6">
          <StatCard
            icon={<Flame size={24} color="#ef4444" />}
            label="Current Streak"
            value={stats.currentStreak}
            suffix=" days"
            color="#ef4444"
          />
          <StatCard
            icon={<Zap size={24} color="#f59e0b" />}
            label="Longest Streak"
            value={stats.longestStreak}
            suffix=" days"
            color="#f59e0b"
          />
          <StatCard
            icon={<Calendar size={24} color="#3b82f6" />}
            label="Total Habits"
            value={stats.totalHabits}
            color="#3b82f6"
          />
          <StatCard
            icon={<TrendingUp size={24} color="#22c55e" />}
            label="Total Completions"
            value={stats.totalCompletions}
            color="#22c55e"
          />
        </View>

        {/* Weekly progress */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Weekly Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-6"
            >
              {stats.weeklyProgress.map((day, index) => (
                <WeekDayBar
                  key={day.day}
                  day={day.day}
                  completed={day.completed}
                  total={day.total}
                  index={index}
                />
              ))}
            </ScrollView>
          </CardContent>
        </Card>

        {/* Achievements */}
        <View className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-3">
            Achievements
          </Text>
          {stats.achievements.map((achievement, index) => (
            <AchievementCard
              key={achievement.id}
              achievement={achievement}
              index={index}
            />
          ))}
        </View>

        {/* Bottom spacing */}
        <View className="h-8" />
      </FadeIn>
    </Container>
  );
}
