"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Reusable clipboard copy hook with automatic timer cleanup to prevent
 * state updates on unmounted components.
 */
export function useCopyFeedback(resetDelayMs = 2500) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copyText = useCallback(
    async (text: string) => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => setCopied(false), resetDelayMs);
      } catch {
        setCopied(false);
      }
    },
    [resetDelayMs]
  );

  return { copied, copyText };
}
