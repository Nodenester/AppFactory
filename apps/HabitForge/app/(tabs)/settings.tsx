import { View, Text, ScrollView, Pressable } from "react-native";
import { router } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";
import { FadeIn, ScalePress } from "@/components/Animated";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Settings as SettingsIcon, Bell, Shield, Info, LogOut, User } from "lucide-react-native";

function SettingItem({ icon, label, onPress }: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <ScalePress onPress={onPress}>
      <View className="flex-row items-center gap-4 py-3 border-b border-gray-100 last:border-0">
        <View className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
          {icon}
        </View>
        <View className="flex-1">
          <Text className="text-base text-gray-900">{label}</Text>
        </View>
        <Text className="text-gray-400">{">"}</Text>
      </View>
    </ScalePress>
  );
}

export default function SettingsScreen() {
  const { session, signOut } = useAuth();

  return (
    <Container>
      <FadeIn className="pt-4">
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View className="mb-6">
            <Text className="text-2xl font-bold text-gray-900 mb-1">
              Settings
            </Text>
            <Text className="text-sm text-gray-500">
              Customize your HabitForge experience
            </Text>
          </View>

          {/* User card */}
          <Card className="mb-6">
            <CardContent className="pt-4">
              <View className="flex-row items-center gap-4">
                <Avatar size="lg">
                  <AvatarFallback className="bg-blue-500 text-white">
                    <User size={24} color="white" />
                  </AvatarFallback>
                </Avatar>
                <View className="flex-1">
                  {session ? (
                    <>
                      <Text className="font-semibold text-gray-900 mb-1">
                        {session.user.email}
                      </Text>
                      <Badge variant="secondary" className="bg-green-50">
                        <Text className="text-xs text-green-700">Signed in</Text>
                      </Badge>
                    </>
                  ) : (
                    <>
                      <Text className="font-semibold text-gray-900 mb-1">
                        Not signed in
                      </Text>
                      <Text className="text-sm text-gray-500">
                        Sign in to sync across devices
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </CardContent>
          </Card>

          {/* Settings sections */}
          <Card className="mb-6">
            <CardContent className="pt-2">
              <SettingItem
                icon={<Bell size={20} color="#6b7280" />}
                label="Notifications"
                onPress={() => {/* TODO: Notifications settings */}}
              />
              <SettingItem
                icon={<Shield size={20} color="#6b7280" />}
                label="Privacy & Security"
                onPress={() => {/* TODO: Privacy settings */}}
              />
              <SettingItem
                icon={<Info size={20} color="#6b7280" />}
                label="About"
                onPress={() => {/* TODO: About screen */}}
              />
            </CardContent>
          </Card>

          {/* App info */}
          <Card className="mb-6">
            <CardContent className="pt-4">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-sm text-gray-600">HabitForge</Text>
                <Badge variant="secondary">
                  <Text className="text-xs">v1.0.0</Text>
                </Badge>
              </View>
              <Text className="text-xs text-gray-500 leading-5">
                Build better habits, one day at a time. Track your 21-day journey and celebrate every win.
              </Text>
            </CardContent>
          </Card>

          {/* Sign out */}
          {session && (
            <ScalePress onPress={signOut}>
              <Card className="mb-6 border-red-200">
                <CardContent className="pt-4">
                  <View className="flex-row items-center justify-center gap-2">
                    <LogOut size={20} color="#ef4444" />
                    <Text className="font-semibold text-red-500">Sign Out</Text>
                  </View>
                </CardContent>
              </Card>
            </ScalePress>
          )}

          <View className="h-8" />
        </ScrollView>
      </FadeIn>
    </Container>
  );
}
