import React, { useState, useRef } from "react";
import Modal from "react-modal";
import axios from "axios";
import TypingText from "./TypingText";
import "./BlogAnalysisModal.css";
import typingSound from './Assets/typing-sound.mp3';
import { jwtDecode } from "jwt-decode";

const BlogAnalysisModal = ({ isOpen, onClose, blogHtml }) => {
  const [analysisType, setAnalysisType] = useState("truth");
  const [response, setResponse] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [wasTruncated, setWasTruncated] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);
  const audioRef = useRef();

  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const startAnalysis = async () => {
    setIsAnalyzing(true);
    setResponse("");
    setWasTruncated(false);
    setError("");

    try {
      // ✅ Get userId from localStorage token
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token not found");
      const decoded = jwtDecode(token);

      // ✅ Try to decrement tokens before analysis
      await axios.post(`${TRIGGER}/decrement-tokens`, {
        userId: decoded.userId,
        amount: 1,
      });

      // ✅ Setup abort controller
      controllerRef.current = new AbortController();

      // ✅ Start AI blog analysis
      const res = await axios.post(
        `${TRIGGER}/api/analyze-blog`,
        { content: blogHtml, focus: analysisType },
        { signal: controllerRef.current.signal }
      );

      setResponse(res.data.analysis);
      if (res.data.truncated) setWasTruncated(true);
    } catch (err) {
      console.error("Analysis error:", err);

      if (axios.isCancel(err)) {
        setResponse("⚠️ Analysis stopped by user.");
      } else if (err.response?.data?.error === "Insufficient tokens") {
        setError("⚠️ Insufficient tokens to run analysis.");
      } else {
        setResponse("⚠️ Failed to analyze post. Try again later.");
      }

      // ✅ Auto-refund on failure
      try {
        const token = localStorage.getItem("token");
        if (token) {
          const decoded = jwtDecode(token);
          await axios.post(`${TRIGGER}/increment-tokens`, {
            userId: decoded.userId,
            amount: 1,
          });
        }
      } catch (refundErr) {
        console.error("Refund failed:", refundErr);
      }
    } finally {
      setIsAnalyzing(false);
      controllerRef.current = null;
    }
  };

  const stopAnalysis = () => {
    if (controllerRef.current) {
      controllerRef.current.abort();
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
        disabled={isAnalyzing} // disable during request
      >
        <option value="overall">Overall Review</option>
        <option value="truth">Truthfulness</option>
        <option value="grammar">Grammar</option>
        <option value="style">Writing Style</option>
        <option value="bias">Bias</option>
      </select>

      <div className="analyze-buttons">
        <button onClick={onClose} className="cancel-btn" disabled={isAnalyzing}>
          Cancel
        </button>

        {!isAnalyzing ? (
          <button
            className="generate-btn"
            onClick={startAnalysis}
          >
            Start Analysis
          </button>
        ) : (
          <button
            className="stop-btn"
            onClick={stopAnalysis}
          >
            ⏹ Stop
          </button>
        )}

        <button onClick={() => setMuted(!muted)} className="mute-btn">
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {error && <div className="error-text">{error}</div>}

      {wasTruncated && (
        <div className="truncate-warning">
          ⚠️ This blog post is long. Only the first portion was analyzed.
        </div>
      )}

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
