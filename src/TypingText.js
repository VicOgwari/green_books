import React, { useEffect, useRef, useState } from "react";
import typingSound from './Assets/typing-sound.mp3';
import "./TypingText.css";
import ReactMarkdown from "react-markdown";

const TypingText = ({ fullText = "", muted }) => {
  const [typed, setTyped] = useState("");
  const indexRef = useRef(0);
  const audioRef = useRef(new Audio(typingSound));
  const frameRef = useRef();

  useEffect(() => {
    setTyped("");
    indexRef.current = 0;
    const speed = Math.max(10, 4000 / fullText.length);

    const typeChar = () => {
      if (indexRef.current < fullText.length) {
        const nextChar = fullText.charAt(indexRef.current);
        setTyped((prev) => prev + nextChar);
        indexRef.current += 1;

        if (!muted && audioRef.current?.paused) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }

        frameRef.current = setTimeout(typeChar, speed);
      }
    };

    typeChar();

    return () => {
      clearTimeout(frameRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, [fullText]); // 🔁 Only depend on `fullText`, NOT `muted`

  return (
    <div className="typed-output">
      <ReactMarkdown>{typed}</ReactMarkdown>
    </div>
  );
};

export default TypingText;
