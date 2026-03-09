import { View, Text } from "react-native";
import { Container } from "@/components/Container";

export default function HomeScreen() {
  return (
    <Container>
      <View className="flex-1 justify-center items-center gap-3">
        <Text className="text-3xl font-bold">AppFactory</Text>
        <Text className="text-gray-500 text-center text-base">
          This is the home screen. Replace this with your app.
        </Text>
      </View>
    </Container>
  );
}
