import React, { useState, useRef } from "react";
import Modal from "react-modal";
import "./DocumentDigestModal.css";
import axios from "axios";
import TypingText from "./TypingText";
import typingSound from "./Assets/typing-sound.mp3";

const DocumentDigestModal = ({ fileUrl, onClose }) => {
  const [studyGoal, setStudyGoal] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [muted, setMuted] = useState(false);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const audioRef = useRef();

  const handleSubmit = async () => {
    if (!studyGoal.trim()) {
      alert("Please describe your goal or what you hope to understand.");
      return;
    }

    setLoading(true);
    setAiResult("");

    try {
      const res = await axios.post(`${TRIGGER}/api/digest-doc`, {
        fileUrl,
        studyGoal,
        difficulty,
      });

      setAiResult(res.data.digest);
    } catch (err) {
      console.error("Digest fetch error:", err);
      alert("Failed to generate digest.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen
      onRequestClose={onClose}
      className="digest-modal"
      overlayClassName="digest-modal-overlay"
    >
      <button className="close-button" onClick={onClose}>✖</button>
      <h2>🧠 Understand This Document</h2>

      {!loading && !aiResult && (
        <>
          <label htmlFor="goal">What would you like to understand?</label>
          <textarea
            id="goal"
            value={studyGoal}
            onChange={(e) => setStudyGoal(e.target.value)}
            placeholder="E.g., Explain the accounting terms in this document"
          />

          <label htmlFor="difficulty">Preferred Explanation Level</label>
          <select
            id="difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>

          <div className="button-row">
            <button className="cancel-btn" onClick={onClose}>Cancel</button>
            <button className="generate-btn" onClick={handleSubmit}>Start Digest</button>
            <button className="mute-toggle" onClick={() => setMuted(!muted)}>
              {muted ? "🔇 Unmute" : "🔊 Mute"}
            </button>
          </div>
        </>
      )}

      {loading && (
        <div className="thinking-text pulse-text">Just a sec...</div>
      )}

      {!loading && aiResult && (
        <div className="digest-result">
          <h3>📝 Digest Summary</h3>
          <TypingText fullText={aiResult} muted={muted} />
          <div className="retry-row">
            <button className="generate-btn" onClick={handleSubmit}>Try Again</button>
            <button className="cancel-btn" onClick={onClose}>Close</button>
          </div>
        </div>
      )}

      <audio ref={audioRef} src={typingSound} preload="auto" />
    </Modal>
  );
};

export default DocumentDigestModal;
