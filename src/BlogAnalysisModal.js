import React, { useState, useRef } from "react";
import Modal from "react-modal";
import axios from "axios";
import TypingText from "./TypingText"; // 💡 your reusable typing component
import "./BlogAnalysisModal.css";
import typingSound from './Assets/typing-sound.mp3';

const BlogAnalysisModal = ({ isOpen, onClose, blogHtml }) => {
  const [analysisType, setAnalysisType] = useState("truth");
  const [response, setResponse] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef();

  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const startAnalysis = async () => {
    setIsAnalyzing(true);
    setResponse("");
    try {
      const res = await axios.post(`${TRIGGER}/api/analyze-blog`, {
        content: blogHtml,
        focus: analysisType,
      });
      setResponse(res.data.analysis);
    } catch (err) {
      setResponse("⚠️ Failed to analyze post. Try again later.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="analyze-modal"
      overlayClassName="analyze-overlay"
    >
      <button onClick={onClose} className="close-button">✖</button>

      <h2>🧠 AI Blog Review</h2>

      <label>Select Focus Area:</label>
      <select
        value={analysisType}
        onChange={(e) => setAnalysisType(e.target.value)}
        style={{ width: "100%", padding: "8px", marginBottom: "12px" }}
      >
        <option value="overall">Overall Review</option>
        <option value="truth">Truthfulness</option>
        <option value="grammar">Grammar</option>
        <option value="style">Writing Style</option>
        <option value="bias">Bias</option>
      </select>

      <div className="analyze-buttons">
        <button onClick={onClose} className="cancel-btn">Cancel</button>
        <button
          className="generate-btn"
          disabled={isAnalyzing}
          onClick={startAnalysis}
        >
          {isAnalyzing ? "Analyzing..." : "Start Analysis"}
        </button>
        <button onClick={() => setMuted(!muted)} className="mute-btn">
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {isAnalyzing && <div className="thinking-text pulse-text">Just a sec...</div>}

      {response && (
        <div className="ai-response">
          <h3>📘 AI Review</h3>
          <TypingText fullText={response} muted={muted} />
        </div>
      )}

      <audio ref={audioRef} src={typingSound} preload="auto" />
    </Modal>
  );
};

export default BlogAnalysisModal;
