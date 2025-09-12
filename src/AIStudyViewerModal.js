import React, { useState, useEffect, useRef } from 'react';
import Modal from 'react-modal';
import axios from 'axios';
import TypingText from './TypingText';
import { jwtDecode } from 'jwt-decode';
import './AIStudyViewerModal.css';

Modal.setAppElement('#root');

const TRIGGER = process.env.REACT_APP_TRIGGER;

const AIStudyViewerModal = ({
  isOpen,
  onClose,
  chunks,
  studySettings,
  onGoToPage,
  onUseFeedback
}) => {
  const [selectedChunkIndex, setSelectedChunkIndex] = useState(0);
  const [aiResponse, setAIResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [duration, setDuration] = useState(studySettings?.duration || '1 week');
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const abortControllerRef = useRef(null);

  // Reset modal state on open
  useEffect(() => {
    if (isOpen && chunks?.length) {
      setSelectedChunkIndex(0);
      setAIResponse('');
      setCustomQuery('');
      setDuration(studySettings?.duration || '1 week');
      setMuted(false);
      setError('');
    }
  }, [isOpen, chunks, studySettings?.duration]);

  const getUserId = () => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Token not found');
    const decoded = jwtDecode(token);
    return decoded.userId;
  };

  const handleChunkSelect = async (index) => {
    try {
      setError('');
      setSelectedChunkIndex(index);
      setAIResponse('');
      setLoading(true);

      const chunk = chunks[index];
      onGoToPage?.(chunk.startPage);

      const userId = getUserId();

      // Step 1: Decrement token
      const decRes = await axios.post(`${TRIGGER}/decrement-tokens`, {
        userId,
        amount: 1
      });

      if (decRes.data.error) {
        setError('Insufficient tokens');
        setLoading(false);
        return;
      }

      // Step 2: Trigger AI
      abortControllerRef.current = new AbortController();

      const res = await axios.post(
        `${TRIGGER}/api/study-ai`,
        {
          content: chunk.text,
          settings: { ...studySettings, duration, query: customQuery },
          chunkNumber: index + 1,
          totalChunks: chunks.length
        },
        { signal: abortControllerRef.current.signal }
      );

      setAIResponse(res.data.message);
    } catch (err) {
      if (axios.isCancel(err)) {
        setError('Generation stopped by user.');
      } else if (err.response?.data?.error === 'Insufficient tokens') {
        setError('Insufficient tokens');
      } else {
        setError('Error loading AI feedback.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setLoading(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="ai-study-modal"
      overlayClassName="ai-study-overlay"
    >
      <button className="close-btn" onClick={onClose} disabled={loading}>✖</button>
      <h2 className="study-title">📖 AI-Powered Study Room</h2>
      <p className="study-subtext">
        Break down complex documents and study smarter, not harder! 🎓
      </p>

      {/* Error */}
      {error && <p className="error-msg">{error}</p>}

      {/* Study Duration */}
      <div className="query-input">
        <label>⏱️ How long do you plan to study this document?</label>
        <input
          type="text"
          placeholder="e.g. 2 weeks, 5 days"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          disabled={loading}
        />
      </div>

      {/* Chunk Selector */}
      <div className="chunk-selector">
        {chunks.map((chunk, i) => (
          <button
            key={i}
            className={`chunk-btn ${i === selectedChunkIndex ? 'active' : ''}`}
            onClick={() => handleChunkSelect(i)}
            disabled={loading}
          >
            Section {i + 1} (pg {chunk.startPage}–{chunk.endPage})
          </button>
        ))}
      </div>

      {/* AI Output */}
      <div className="ai-response-container">
        {loading ? (
          <div>
            <p className="loading-msg">⏳ Generating personalized study guide...</p>
            <button onClick={handleStop} className="stop-btn">🛑 Stop</button>
          </div>
        ) : aiResponse ? (
          <div className="ai-output">
            <h4>
              📝 Study Guide for Section {selectedChunkIndex + 1}
              <button
                className="mute-btn"
                onClick={() => setMuted((prev) => !prev)}
              >
                {muted ? '🔇 Unmute' : '🔊 Mute'}
              </button>
            </h4>
            <TypingText fullText={aiResponse} muted={muted} />

            {/* Feedback Actions */}
            <div className="feedback-actions">
              <button
                onClick={() => onUseFeedback?.('comment')}
                className="action-btn comment"
                disabled={loading}
              >
                💬 Use as Comment
              </button>
              <button
                onClick={() => onUseFeedback?.('blog')}
                className="action-btn blog"
                disabled={loading}
              >
                📝 Post as Blog
              </button>
            </div>
          </div>
        ) : (
          <p className="empty-msg">Start by selecting a section and asking a question.</p>
        )}
      </div>

      {/* Custom Query */}
      <div className="query-input">
        <label>💬 Ask the AI something specific:</label>
        <textarea
          placeholder="e.g. Summarize this for exams, give me flashcards..."
          value={customQuery}
          onChange={(e) => setCustomQuery(e.target.value)}
          disabled={loading}
        />
        <button
          className="study-fetch-btn"
          onClick={() => handleChunkSelect(selectedChunkIndex)}
          disabled={loading}
        >
          🤖 Get Feedback
        </button>
      </div>
    </Modal>
  );
};

export default AIStudyViewerModal;
