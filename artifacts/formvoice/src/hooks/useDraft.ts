import { useState, useEffect } from "react";
import { FormState } from "@/lib/parseTranscript";

const DRAFT_KEY = "formvoice-draft-v1";

export interface AppDraft {
  transcript: string;
  formState: Partial<FormState>;
}

export function useDraft(initialState: AppDraft) {
  const [draft, setDraft] = useState<AppDraft>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load draft", e);
    }
    return initialState;
  });

  useEffect(() => {
    const timeout = setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }, 500);
    return () => clearTimeout(timeout);
  }, [draft]);

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraft({ transcript: "", formState: {} });
  };

  return { draft, setDraft, clearDraft };
}
