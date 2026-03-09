import { useEffect, useRef } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import { useAuth } from "./useAuth";

let sessionId: string | null = null;

function getSessionId(): string {
  if (!sessionId) {
    sessionId = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
      /[xy]/g,
      (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      },
    );
  }
  return sessionId;
}

export function useAnalytics() {
  const { session } = useAuth();
  const screenRef = useRef<string | null>(null);

  const track = async (
    event: string,
    data: Record<string, unknown> = {},
  ) => {
    if (!supabaseConfigured) return;

    await supabase.from("analytics_events").insert({
      user_id: session?.user?.id ?? null,
      event,
      screen: screenRef.current,
      data,
      session_id: getSessionId(),
    });
  };

  const trackScreen = (name: string) => {
    screenRef.current = name;
    track("screen_view", { screen: name });
  };

  useEffect(() => {
    track("session_start");
  }, []);

  return { track, trackScreen };
}
