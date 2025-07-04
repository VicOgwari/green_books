import React, { useState, useRef } from 'react';
import { Modal, Box, TextField, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileAlt, faVideo, faMicrophoneAlt, faChalkboardTeacher, faRecordVinyl } from '@fortawesome/free-solid-svg-icons';
import './Studio.css'

const Studio = () => {
    const [studioSelectionOpen, setStudioSelectionOpen] = useState(false);
    const [lectureType, setLectureType] = useState(null);

    const [modalIsOpen, setModalIsOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [convertedFile, setConvertedFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [title, setTitle] = useState('');
    const [creatorName, setCreatorName] = useState(localStorage.getItem('userName') || '');
    const bottomRef = useRef(null); 
    const navigate = useNavigate();
  


    const openStudioSelection = () => {
        setStudioSelectionOpen(true);
    };

    const selectLectureType = (type) => {
        setLectureType(type);
        setStudioSelectionOpen(false);
        document.getElementById('fileInput').click(); // Prompt for file selection
    };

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

    const handleSubmitTitle = () => {
        setModalIsOpen(false);

        if (selectedFile) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const fileURL = URL.createObjectURL(selectedFile); // Create temporary URL

                sessionStorage.setItem('lectureData', JSON.stringify({
                    fileData: fileURL,
                    fileType: selectedFile.type,
                    fileName: selectedFile.name,
                    title,
                    creatorName
                }));

                // Route based on selected studio type
                if (lectureType === 'lecture-sharing') {
                    window.open(`/lecture-sharing/${title}`, '_blank');
                } else {
                    window.open(`/lecture/${title}`, '_blank');
                }
            };
            reader.readAsDataURL(selectedFile);
        }
    };

  
    const convertToPDF = async (file) => {
      const formData = new FormData();
      formData.append('file', file);
    
      try {
        const response = await fetch('/api/convert-to-pdf', {
            method: 'POST',
            body: formData
          });
        
        if (!response.ok) {
            throw new Error('Error converting file');
        }

        const blob = await response.blob();
        return new File([blob], 'converted.pdf', { type: 'application/pdf' });

      } catch (error) {
        console.log(`Error: ${error.message}`)
      }
    };
  
    // const handleSubmitTitle = () => {
    //     setModalIsOpen(false);
      
    //     // Check if a file is selected and convert it to Base64
    //     if (convertedFile || selectedFile) {
    //       const file = convertedFile || selectedFile;
    //       const reader = new FileReader();
    //       reader.onloadend = () => {
    //         const base64Data = reader.result;
            
    //         // Store lecture data with Base64 file content in sessionStorage
    //         sessionStorage.setItem('lectureData', JSON.stringify({
    //           fileData: base64Data,
    //           fileType: file.type,  // Store file type for reconstructing Blob later
    //           fileName: file.name,  // Store the original file name
    //           title,
    //           creatorName
    //         }));
      
    //         // Open the lecture studio in a new tab with the title
    //         // window.open(`/lecture/${title}`, '_blank');
    //         window.open(`/lecture-sharing/${title}`, '_blank');

    //       };
      
    //       reader.readAsDataURL(file);  // Convert file to Base64
    //     } else {
    //       // If there's no file, simply store the title
    //       sessionStorage.setItem('lectureData', JSON.stringify({ title }));
    //       window.open(`/lecture/${title}`, '_blank');
    //     }
    //   };
      
    const scrollToBottom = () => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="studio-container">
            {/* Optional: Background Video */}
            {/* <video className="studio-background-video" autoPlay muted loop>
                <source src="path_to_your_video.mp4" type="video/mp4" />
                Your browser does not support the video tag.
            </video> */}

            <div className="studio-overlay">
                <h1 className="studio-title">Welcome to the Lecture Studio</h1>
                <p className="studio-text">
                    Create high-quality audio-visual lectures with screen sharing. Begin your recording journey today.
                </p>
                <button
                className="begin-button" 
                onClick={scrollToBottom}>
                    Continue without reading
                </button>
            </div>

            <div className="studio-features">
                <div className="feature-box">
                    <FontAwesomeIcon icon={faVideo} className='feature-icon' />
                    <p>Capture Screen &amp; Camera</p>
                </div>
                <div className="feature-box">
                    <FontAwesomeIcon icon={faFileAlt} className='feature-icon' />
                    <p>Document Viewer for content reference</p>
                </div>
                <div className="feature-box">
                    <FontAwesomeIcon icon={faMicrophoneAlt} className='feature-icon' />
                    <p>High-Quality Audio</p>
                </div>
            </div>

            {/* Additional Content Sections */}
            {/* <div className="studio-description">
                <h2>Our Vision</h2>
                <p>
                    The Lecture Studio is designed to empower educators and content creators to deliver comprehensive and accessible lectures. Whether you're teaching a full course or a single lecture, our tools help you break down complex documents into manageable segments, creating a seamless learning experience for your students.
                </p>
            </div> */}

            <div className="studio-how-it-works">
                <h2>How It Works</h2>
                <div className="how-it-works-steps">
                    <div className="step">
                        <h3>Only on Computers</h3> 
                        <p>
                            The studio is only available on computers. Experience a unique lecture creation process that integrates seamlessly with your teaching materials.
                        </p>
                    </div>
                    <div className="step">
                        <h3>1. Segment Your Content</h3>
                        <p>
                            Divide your course materials into smaller, focused segments. Each segment can be transformed into individual lectures, making it easier for students to digest and revisit specific topics.
                        </p>
                    </div>
                    <div className="step">
                        <h3>2. Create Playlists</h3>
                        <p>
                            Organize your segmented lectures into playlists. This allows you to structure your course in a logical flow, guiding students through the learning process step-by-step.
                        </p>
                    </div>
                    <div className="step">
                        <h3>3. Record & Publish</h3>
                        <p>
                            Use our recording tools to capture audio and video, integrate your documents seamlessly, and publish your lectures for students to access anytime, anywhere.
                        </p>
                    </div>
                </div>
            </div>

            <div className="studio-accessibility">
                <h2>Accessible Anytime, Anywhere</h2>
                <p>
                    Transform your teaching experience and provide your students with flexible, high-quality educational resources. Start creating your lectures today and make knowledge accessible to anyone who seeks it.
                </p>
                <button className="begin-button" onClick={openStudioSelection}>Begin Here</button>
            
            </div>

           

            <div ref={bottomRef}></div>

        <input 
            id="fileInput" 
            type="file" 
            accept=".pdf, .doc, .docx" 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
        />
        {isLoading && <p>Converting document, please wait...</p>}
        {/* Studio Selection Modal */}
        <Modal className="modal-overlay" open={studioSelectionOpen} onClose={() => setStudioSelectionOpen(false)}>
                <Box className="modal-box">
                    <h2 className="modal-title">Select Your Studio</h2>
                    <div className="studio-options">
                        <div className="studio-option" onClick={() => selectLectureType('lecture-sharing')}>
                            <FontAwesomeIcon icon={faChalkboardTeacher} className="studio-icon" />
                            <p>Lecture Sharing</p>
                        </div>
                        <div className="studio-option" onClick={() => selectLectureType('lecture-recording')}>
                            <FontAwesomeIcon icon={faRecordVinyl} className="studio-icon" />
                            <p>Lecture Recording</p>
                        </div>
                    </div>
                </Box>
            </Modal>

        {/* Title Modal */}
        <Modal className='modal-overlay' open={modalIsOpen} onClose={() => setModalIsOpen(false)}>
                <Box className="modal-box">
                    <h2 className="modal-title">Set Lecture Title</h2>
                    <TextField 
                        label="Lecture Title" 
                        variant="outlined" 
                        fullWidth 
                        value={title} 
                        onChange={(e) => setTitle(e.target.value)}
                    />
                    <TextField 
                        label="Creator's name" 
                        variant="outlined" 
                        fullWidth 
                        value={creatorName} 
                        onChange={(e) => setCreatorName (e.target.value)}
                    />
                    <Button 
                        variant="contained" 
                        color="primary" 
                        onClick={handleSubmitTitle} 
                        disabled={!title.trim() || !creatorName.trim()}
                    >
                        Confirm Titles
                    </Button>
                </Box>
        </Modal>

        </div>
    );
};

export default Studio;
