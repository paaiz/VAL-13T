"use client";

import { useEffect, useState } from "react";

interface TypewriterHookProps {
  phrases: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseMs?: number;
}

export default function TypewriterHook({
  phrases,
  typingSpeed = 62,
  deletingSpeed = 34,
  pauseMs = 2000,
}: TypewriterHookProps) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [text, setText] = useState(phrases[0] ?? "");
  const [phase, setPhase] = useState<"pause" | "deleting" | "typing">("pause");

  useEffect(() => {
    const currentPhrase = phrases[phraseIndex] ?? "";
    let timer: ReturnType<typeof setTimeout>;

    if (phase === "pause") {
      timer = setTimeout(() => setPhase("deleting"), pauseMs);
    } else if (phase === "deleting") {
      if (text.length > 0) {
        timer = setTimeout(() => setText(currentPhrase.slice(0, text.length - 1)), deletingSpeed);
      } else {
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
        setPhase("typing");
      }
    } else if (phase === "typing") {
      if (text.length < currentPhrase.length) {
        timer = setTimeout(() => setText(currentPhrase.slice(0, text.length + 1)), typingSpeed);
      } else {
        setPhase("pause");
      }
    }

    return () => clearTimeout(timer);
  }, [text, phase, phraseIndex, phrases, typingSpeed, deletingSpeed, pauseMs]);

  return (
    <span className="inline-flex items-baseline text-[#ff4655]">
      <span>{text}</span>
      <span
        aria-hidden="true"
        className="ml-0.5 inline-block h-[0.88em] w-[3px] translate-y-[0.06em] animate-pulse rounded-full bg-[#ff4655]"
      />
    </span>
  );
}
