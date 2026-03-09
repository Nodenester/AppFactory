import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useFeedback, type FeedbackItem } from "@/lib/useFeedback";

const categories: { value: FeedbackItem["category"]; label: string }[] = [
  { value: "feature", label: "Feature" },
  { value: "bug", label: "Bug" },
  { value: "improvement", label: "Improvement" },
];

export default function SubmitFeedbackScreen() {
  const { addFeedback } = useFeedback();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] =
    useState<FeedbackItem["category"]>("feature");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setLoading(true);
    setError("");
    const { error: err } = await addFeedback(
      title.trim(),
      description.trim(),
      category,
    );
    if (err) {
      setError(err.message);
      setLoading(false);
    } else {
      router.back();
    }
  };

  const inputClass =
    "border border-gray-200 rounded-xl px-4 py-3.5 text-base bg-gray-50";

  return (
    <Container>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 gap-4 mt-4"
      >
        <Text className="text-2xl font-bold">Submit Feedback</Text>

        {error ? <Text className="text-red-500">{error}</Text> : null}

        <TextInput
          className={inputClass}
          placeholder="Title"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          className={`${inputClass} min-h-[100px]`}
          placeholder="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <View className="gap-2">
          <Text className="text-sm font-medium text-gray-600">Category</Text>
          <View className="flex-row gap-2">
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.value}
                className={`px-4 py-2 rounded-full ${category === cat.value ? "bg-black" : "bg-gray-100"}`}
                onPress={() => setCategory(cat.value)}
              >
                <Text
                  className={`text-sm font-medium ${category === cat.value ? "text-white" : "text-gray-700"}`}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Button title="Submit" onPress={handleSubmit} loading={loading} />
        <Button
          title="Cancel"
          variant="secondary"
          onPress={() => router.back()}
        />
      </KeyboardAvoidingView>
    </Container>
  );
}
