import { useState, useCallback } from 'react';
import { supabase } from './supabase';

interface UseAIOptions {
  feature: string;
  model?: string;
}

interface AIResponse {
  result: string;
  tokensUsed: number;
}

export function useAI({ feature, model }: UseAIOptions) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (prompt: string): Promise<AIResponse | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ai-proxy', {
        body: { prompt, feature, model },
      });

      if (fnError) throw fnError;
      return data as AIResponse;
    } catch (err: any) {
      setError(err.message || 'AI request failed');
      return null;
    } finally {
      setLoading(false);
    }
  }, [feature, model]);

  return { generate, loading, error };
}
