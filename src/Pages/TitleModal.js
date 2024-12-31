import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ModalStyles.css'; // Import common styles

const TitleModal = ({ isOpen, onClose, setLectureTitle }) => {
  const [title, setTitle] = useState('');
  const navigate = useNavigate();

  const handleSubmitTitle = () => {
    if (title.trim()) {
      setLectureTitle(title);
      onClose(); // Close modal
      navigate(`/lecture/${title}`, { state: { title } });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Set Lecture Title</h2>
        <input
          type="text"
          placeholder="Enter Lecture Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="modal-input"
        />
        <button onClick={handleSubmitTitle} className="modal-button">Submit</button>
        <button onClick={onClose} className="modal-close">Cancel</button>
      </div>
    </div>
  );
};

export default TitleModal;
