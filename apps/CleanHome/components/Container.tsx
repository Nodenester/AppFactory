import { SafeAreaView } from "react-native-safe-area-context";

export function Container({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView className="flex-1 bg-white px-5">{children}</SafeAreaView>
  );
}
