import { useEffect, useState, useCallback } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import { useAuth } from "./useAuth";

export type FeedbackItem = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: "feature" | "bug" | "improvement";
  status: "open" | "planned" | "in-progress" | "done";
  vote_count: number;
  created_at: string;
  user_voted?: boolean;
};

export function useFeedback() {
  const { session } = useAuth();
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFeedback = useCallback(async () => {
    if (!supabaseConfigured || !session) {
      setLoading(false);
      return;
    }

    const { data: feedback } = await supabase
      .from("feedback")
      .select("*")
      .order("vote_count", { ascending: false });

    if (!feedback) {
      setLoading(false);
      return;
    }

    const { data: votes } = await supabase
      .from("feedback_votes")
      .select("feedback_id")
      .eq("user_id", session.user.id);

    const votedIds = new Set(votes?.map((v: { feedback_id: string }) => v.feedback_id) ?? []);

    setItems(
      feedback.map((item: FeedbackItem) => ({
        ...item,
        user_voted: votedIds.has(item.id),
      })),
    );
    setLoading(false);
  }, [session]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const addFeedback = async (
    title: string,
    description: string,
    category: FeedbackItem["category"] = "feature",
  ) => {
    if (!session) return { error: { message: "Not signed in" } };

    const { error } = await supabase.from("feedback").insert({
      user_id: session.user.id,
      title,
      description,
      category,
    });

    if (!error) await fetchFeedback();
    return { error };
  };

  const toggleVote = async (feedbackId: string) => {
    if (!session) return;

    await supabase.rpc("toggle_vote", { target_feedback_id: feedbackId });
    await fetchFeedback();
  };

  return { items, loading, addFeedback, toggleVote, refresh: fetchFeedback };
}
