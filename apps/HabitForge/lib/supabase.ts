import { createClient, SupabaseClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

// Gracefully handle missing config (local dev without Supabase)
const hasConfig = supabaseUrl.length > 0 && supabaseKey.length > 0;

export const supabase: SupabaseClient = hasConfig
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        ...(Platform.OS !== "web" && { storage: AsyncStorage }),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : (new Proxy({} as SupabaseClient, {
      get: () => () => ({ data: null, error: { message: "Supabase not configured. Add EXPO_PUBLIC_SUPABASE_URL to .env" } }),
    }));

export { hasConfig as supabaseConfigured };
