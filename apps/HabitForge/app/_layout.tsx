import "../global.css";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
        <Stack.Screen name="submit-feedback" options={{ presentation: "modal" }} />
        <Stack.Screen name="feedback-detail" options={{ presentation: "modal" }} />
      </Stack>
    </SafeAreaProvider>
  );
}
