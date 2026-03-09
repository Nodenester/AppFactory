import { View, Text } from "react-native";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";

export default function SettingsScreen() {
  const { session, signOut } = useAuth();

  return (
    <Container>
      <View className="flex-1 justify-center items-center gap-4">
        <Text className="text-2xl font-bold">Settings</Text>

        {session ? (
          <>
            <Text className="text-gray-500">{session.user.email}</Text>
            <Button title="Sign Out" variant="secondary" onPress={signOut} />
          </>
        ) : (
          <Text className="text-gray-400">Not signed in</Text>
        )}
      </View>
    </Container>
  );
}
