import { useCallback, useRef, useState } from 'react';

export type TranscriptMessage = {
  id: number;
  role: 'user' | 'tutor';
  text: string;
};

const MAX_MESSAGES = 200;

/** Running list of what the learner said and what the tutor replied. */
export function useTranscript() {
  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const messagesRef = useRef<TranscriptMessage[]>([]);
  const idRef = useRef(0);

  const commit = useCallback((next: TranscriptMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const add = useCallback(
    (role: TranscriptMessage['role'], text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      idRef.current += 1;
      commit(
        [...messagesRef.current, { id: idRef.current, role, text: trimmed }].slice(
          -MAX_MESSAGES,
        ),
      );
    },
    [commit],
  );

  const clear = useCallback(() => {
    commit([]);
  }, [commit]);

  /** Replace the list (e.g. when resuming a saved conversation). */
  const restore = useCallback(
    (saved: TranscriptMessage[]) => {
      idRef.current = saved.reduce((max, m) => Math.max(max, m.id), 0);
      commit(saved);
    },
    [commit],
  );

  /** Always-current snapshot, safe to read from async callbacks. */
  const getMessages = useCallback(() => messagesRef.current, []);

  return { messages, add, clear, restore, getMessages };
}
