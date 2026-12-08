
"use client";

import { useState, KeyboardEvent, ChangeEvent, FormEvent } from "react";
import { Paperclip, Mic, ArrowUp } from "lucide-react";

interface MessageInputProps {
  onSend: (message: string) => void;
  initialValue?: string;
}

export default function MessageInput({
  onSend,
  initialValue = "",
}: MessageInputProps) {
  const [message, setMessage] = useState(initialValue);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage) return;

    onSend(trimmedMessage);
    setMessage("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form className="message-composer" onSubmit={handleSubmit}>
      <button type="button" aria-label="Attach file">
        <Paperclip size={22} />
      </button>

      <input
        type="text"
        value={message}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setMessage(e.target.value)
        }
        onKeyDown={handleKeyDown}
        placeholder="Message BlackBull..."
      />

      <button type="button" aria-label="Voice input">
        <Mic size={22} />
      </button>

      <button
        type="submit"
        className="send-button"
        aria-label="Send message"
        disabled={!message.trim()}
      >
        <ArrowUp size={27} />
      </button>
    </form>
  );
}
