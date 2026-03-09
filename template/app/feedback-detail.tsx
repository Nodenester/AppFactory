import { View, Text, ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useFeedback } from "@/lib/useFeedback";

const categoryColors: Record<string, string> = {
  feature: "bg-blue-100",
  bug: "bg-red-100",
  improvement: "bg-green-100",
};

const categoryTextColors: Record<string, string> = {
  feature: "text-blue-700",
  bug: "text-red-700",
  improvement: "text-green-700",
};

const statusColors: Record<string, string> = {
  open: "bg-gray-100",
  planned: "bg-purple-100",
  "in-progress": "bg-yellow-100",
  done: "bg-green-100",
};

const statusTextColors: Record<string, string> = {
  open: "text-gray-600",
  planned: "text-purple-700",
  "in-progress": "text-yellow-700",
  done: "text-green-700",
};

export default function FeedbackDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, toggleVote } = useFeedback();
  const item = items.find((i) => i.id === id);

  if (!item) {
    return (
      <Container>
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-400">Feedback not found.</Text>
        </View>
      </Container>
    );
  }

  return (
    <Container>
      <ScrollView
        className="flex-1 mt-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-4">
          <Text className="text-2xl font-bold">{item.title}</Text>

          <View className="flex-row gap-2">
            <View
              className={`px-2 py-1 rounded-full ${categoryColors[item.category]}`}
            >
              <Text
                className={`text-xs ${categoryTextColors[item.category]}`}
              >
                {item.category}
              </Text>
            </View>
            <View
              className={`px-2 py-1 rounded-full ${statusColors[item.status]}`}
            >
              <Text
                className={`text-xs ${statusTextColors[item.status]}`}
              >
                {item.status}
              </Text>
            </View>
          </View>

          {item.description ? (
            <Text className="text-gray-600 text-base leading-6">
              {item.description}
            </Text>
          ) : null}

          <Text className="text-gray-400 text-sm">
            {new Date(item.created_at).toLocaleDateString()}
          </Text>

          <Button
            title={`${item.user_voted ? "Voted" : "Vote"} (${item.vote_count})`}
            variant={item.user_voted ? "primary" : "secondary"}
            onPress={() => toggleVote(item.id)}
          />
        </View>
      </ScrollView>
    </Container>
  );
}
