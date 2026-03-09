import "../global.css";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
        <Stack.Screen name="add-room" options={{ presentation: "modal" }} />
        <Stack.Screen name="add-task" options={{ presentation: "modal" }} />
      </Stack>
    </SafeAreaProvider>
  );
}
