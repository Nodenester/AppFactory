import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { router, type Href } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";
import { useFeedback, type FeedbackItem } from "@/lib/useFeedback";
import { ChevronUp, Plus } from "lucide-react-native";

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

function FeedbackCard({
  item,
  onVote,
}: {
  item: FeedbackItem;
  onVote: () => void;
}) {
  return (
    <TouchableOpacity
      className="bg-white border border-gray-100 rounded-xl p-4 flex-row gap-3"
      onPress={() =>
        router.push({
          pathname: "/feedback-detail" as string,
          params: { id: item.id },
        } as Href)
      }
    >
      <TouchableOpacity
        className={`items-center justify-center w-12 rounded-lg py-2 ${item.user_voted ? "bg-black" : "bg-gray-100"}`}
        onPress={onVote}
      >
        <ChevronUp size={18} color={item.user_voted ? "#fff" : "#666"} />
        <Text
          className={`text-sm font-bold ${item.user_voted ? "text-white" : "text-gray-700"}`}
        >
          {item.vote_count}
        </Text>
      </TouchableOpacity>

      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold">{item.title}</Text>
        {item.description ? (
          <Text className="text-gray-500 text-sm" numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <View className="flex-row gap-2 mt-1">
          <View
            className={`px-2 py-0.5 rounded-full ${categoryColors[item.category]}`}
          >
            <Text
              className={`text-xs ${categoryTextColors[item.category]}`}
            >
              {item.category}
            </Text>
          </View>
          {item.status !== "open" && (
            <View className="px-2 py-0.5 rounded-full bg-gray-100">
              <Text className="text-xs text-gray-600">{item.status}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function FeedbackScreen() {
  const { session } = useAuth();
  const { items, loading, toggleVote } = useFeedback();

  return (
    <Container>
      <View className="flex-row justify-between items-center mb-4 mt-2">
        <Text className="text-2xl font-bold">Feedback</Text>
        {session && (
          <TouchableOpacity
            className="bg-black rounded-full w-10 h-10 items-center justify-center"
            onPress={() => router.push("/submit-feedback" as Href)}
          >
            <Plus size={20} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {!session ? (
        <View className="flex-1 justify-center items-center gap-3">
          <Text className="text-gray-500 text-center">
            Sign in to view and submit feedback.
          </Text>
          <Button title="Sign In" onPress={() => router.push("/login")} />
        </View>
      ) : loading ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-400">Loading...</Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 justify-center items-center gap-3">
          <Text className="text-gray-400 text-center">
            No feedback yet. Be the first!
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <FeedbackCard item={item} onVote={() => toggleVote(item.id)} />
          )}
          contentContainerStyle={{ gap: 12 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Container>
  );
}
