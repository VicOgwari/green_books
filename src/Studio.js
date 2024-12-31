import React, { useState } from 'react';
import Modal from 'react-modal';
import { useNavigate } from 'react-router-dom';
import UploadModal from './UploadModal';

Modal.setAppElement('#root');

const Studio = () => {
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [lectureTitle, setLectureTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [convertedFile, setConvertedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    setSelectedFile(file);
    if (file.type === 'application/pdf') {
      setModalIsOpen(true);
    } else {
      setIsLoading(true);
      const converted = await convertToPDF(file);
      setConvertedFile(converted);
      setIsLoading(false);
      setModalIsOpen(true);
    }
  };

  const convertToPDF = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
  
    const response = await fetch('/api/convert-to-pdf', {
      method: 'POST',
      body: formData
    });
  
    if (!response.ok) {
      throw new Error('Error converting file');
    }
  
    const blob = await response.blob();
    return new File([blob], 'converted.pdf', { type: 'application/pdf' });
  };

  const handleSubmitTitle = (title) => {
    setLectureTitle(title);
    setModalIsOpen(false);
    navigate(`/lecture/${title}`, { state: { file: convertedFile || selectedFile, title } });
  };

  return (
    <div>
      <h1>Lecture Studio</h1>
      <p>You are inside the studio page.</p>
      <button 
        onClick={() => document.getElementById('fileInput').click()}
        style={{ position: 'fixed', bottom: '20px', right: '20px', padding: '10px', backgroundColor: 'blue', color: 'white' }}
      >
        Select Document
      </button>
      <input 
        id="fileInput" 
        type="file" 
        accept=".pdf, .doc, .docx" 
        style={{ display: 'none' }} 
        onChange={handleFileChange}
      />
      {isLoading && <p>Converting document, please wait...</p>}
      <UploadModal 
        isOpen={modalIsOpen} 
        onRequestClose={() => setModalIsOpen(false)} 
        onSubmit={handleSubmitTitle}
      />
    </div>
  );
};

export default Studio;
