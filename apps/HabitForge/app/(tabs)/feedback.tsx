import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { router, type Href } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";
import { useFeedback, type FeedbackItem } from "@/lib/useFeedback";
import { ChevronUp, Plus, MessageCircle } from "lucide-react-native";
import { FadeIn, StaggerItem, ScalePress, Celebrate } from "@/components/Animated";
import { CountUp } from "@/components/CountUp";
import { EmptyState } from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const categoryColors: Record<string, string> = {
  feature: "bg-blue-100 text-blue-700",
  bug: "bg-red-100 text-red-700",
  improvement: "bg-green-100 text-green-700",
};

const statusColors: Record<string, string> = {
  planned: "bg-purple-100 text-purple-700",
  in_progress: "bg-yellow-100 text-yellow-700",
  done: "bg-green-100 text-green-700",
  open: "bg-gray-100 text-gray-600",
};

function FeedbackCard({
  item,
  onVote,
  index,
}: {
  item: FeedbackItem;
  onVote: () => void;
  index: number;
}) {
  return (
    <StaggerItem index={index}>
      <ScalePress onPress={() =>
        router.push({
          pathname: "/feedback-detail" as string,
          params: { id: item.id },
        } as Href)
      }>
        <Card>
          <CardContent className="pt-4">
            <View className="flex-row gap-3">
              <ScalePress onPress={onVote}>
                <View
                  className={`w-12 rounded-xl py-2 items-center ${
                    item.user_voted ? "bg-blue-500" : "bg-gray-100"
                  }`}
                >
                  <ChevronUp size={18} color={item.user_voted ? "#fff" : "#666"} />
                  <CountUp to={item.vote_count} className={`text-sm font-bold mt-1 ${item.user_voted ? "text-white" : "text-gray-700"}`} />
                </View>
              </ScalePress>
              <View className="flex-1 gap-1">
                <Text className="text-base font-semibold text-gray-900">{item.title}</Text>
                {item.description ? (
                  <Text className="text-sm text-gray-500" numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}
                <View className="flex-row gap-2 mt-2">
                  <Badge className={categoryColors[item.category]}>
                    <Text className="text-xs capitalize">{item.category}</Text>
                  </Badge>
                  {item.status !== "open" && (
                    <Badge className={statusColors[item.status as keyof typeof statusColors] || statusColors.open}>
                      <Text className="text-xs capitalize">{item.status.replace("_", " ")}</Text>
                    </Badge>
                  )}
                </View>
                {item.user_voted && (
                  <Celebrate delay={100}>
                    <View className="flex-row items-center gap-1 mt-1">
                      <View className="w-4 h-4 bg-blue-500 rounded-full items-center justify-center">
                        <View className="w-1.5 h-1 bg-white rounded-br-full" style={{ transform: [{ rotate: "45deg" }] }} />
                      </View>
                      <Text className="text-xs text-blue-600">You voted</Text>
                    </View>
                  </Celebrate>
                )}
              </View>
            </View>
          </CardContent>
        </Card>
      </ScalePress>
    </StaggerItem>
  );
}

export default function FeedbackScreen() {
  const { session } = useAuth();
  const { items, loading, toggleVote } = useFeedback();

  return (
    <Container>
      <FadeIn className="pt-4">
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-2xl font-bold text-gray-900 mb-1">
              Feedback
            </Text>
            <Text className="text-sm text-gray-500">
              Help us improve HabitForge
            </Text>
          </View>
          {session && (
            <ScalePress onPress={() => router.push("/submit-feedback" as Href)}>
              <View className="w-10 h-10 bg-blue-500 rounded-full items-center justify-center">
                <Plus size={20} color="white" />
              </View>
            </ScalePress>
          )}
        </View>

        {!session ? (
          <EmptyState
            icon={<MessageCircle size={48} color="#9ca3af" />}
            title="Sign in to participate"
            description="Join community to share ideas and vote on features"
            actionLabel="Sign In"
            onAction={() => router.push("/login")}
          />
        ) : items.length === 0 && !loading ? (
          <EmptyState
            icon={<MessageCircle size={48} color="#9ca3af" />}
            title="No feedback yet"
            description="Be first to share your ideas!"
          />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <FeedbackCard item={item} onVote={() => toggleVote(item.id)} index={index} />
            )}
            contentContainerStyle={{ gap: 12, paddingBottom: 80 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </FadeIn>
    </Container>
  );
}
