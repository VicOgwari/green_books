import React, { useState } from 'react';
import './DocumentUpload.css'; 

const DocumentUpload = () => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileDetails, setFileDetails] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  const levels = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Masters', 'PhD'];
  const schools = {
    Business: ['A', 'B', 'C'],
    Engineering: ['D', 'E', 'F', 'G'],
    Medicine: [],
    Law: [],
    Economics: []
  };

  const fileIcons = {
    'application/pdf': 'pdf-icon.png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx-icon.png',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx-icon.png',
    'application/vnd.ms-powerpoint': 'pptx-icon.png'
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files).filter(file =>
      Object.keys(fileIcons).includes(file.type)
    );

    if (files.length > 0) {
      setSelectedFiles(files);
      setFileDetails(files.map(() => ({
        description: '',
        levels: [],
        isTestPaper: false,
        isCourseContent: false
      })));
      setCurrentIndex(0); // Reset to first file
      setShowModal(true);
    } else {
      alert('Only PDF and MS Office documents are allowed.');
    }
  };

  const handleLevelChange = (e) => {
    const { value, checked } = e.target;
    const updatedFileDetails = [...fileDetails];
    if (checked) {
      updatedFileDetails[currentIndex].levels.push(value);
    } else {
      updatedFileDetails[currentIndex].levels = updatedFileDetails[currentIndex].levels.filter(level => level !== value);
    }
    setFileDetails(updatedFileDetails);
  };

  const handleDescriptionChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].description = e.target.value;
    setFileDetails(updatedFileDetails);
  };

  const handleTestPaperChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isTestPaper = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isCourseContent = false; // Ensure mutual exclusivity
    }
    setFileDetails(updatedFileDetails);
  };

  const handleCourseContentChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isCourseContent = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isTestPaper = false; // Ensure mutual exclusivity
    }
    setFileDetails(updatedFileDetails);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedFiles.length === 0 || !selectedSchool || !selectedDepartment) {
      alert('Please select at least one file, choose a school, and select a department.');
      return;
    }

    const formData = new FormData();
    selectedFiles.forEach((file, index) => {
      formData.append('files', file);
      formData.append(`description_${index}`, fileDetails[index].description);
      formData.append(`levels_${index}`, fileDetails[index].levels);
      formData.append(`isTestPaper_${index}`, fileDetails[index].isTestPaper);
      formData.append(`isCourseContent_${index}`, fileDetails[index].isCourseContent);
    });
    formData.append('school', selectedSchool);
    formData.append('department', selectedDepartment);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        alert('Documents uploaded successfully');
        setSelectedFiles([]);
        setFileDetails([]);
        setSelectedSchool('');
        setSelectedDepartment('');
        setShowModal(false);
      } else {
        alert('Failed to upload documents');
      }
    } catch (error) {
      console.error('Error uploading documents:', error);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedFiles([]);
    setFileDetails([]);
    setSelectedSchool('');
    setSelectedDepartment('');
  };

  const handleSchoolChange = (e) => {
    const school = e.target.value;
    setSelectedSchool(school);
    setSelectedDepartment(''); // Reset department when school changes
  };

  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value);
  };

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => Math.max(prevIndex - 1, 0));
  };

  const handleNext = () => {
    setCurrentIndex((prevIndex) => Math.min(prevIndex + 1, selectedFiles.length - 1));
  };

  return (
    <div>
      <button className="upload-button" onClick={() => document.getElementById('file-input').click()}>
        +
      </button>

      <input 
        id="file-input" 
        type="file" 
        style={{ display: 'none' }} 
        accept=".pdf, .docx, .xlsx, .pptx"
        multiple
        onChange={handleFileChange} 
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <button className="close-button" onClick={handleCloseModal}>
              &times;
            </button>

            <h3>Describe the Document</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="school-select">Select School:</label>
                <select 
                  id="school-select"
                  value={selectedSchool}
                  onChange={handleSchoolChange}
                >
                  <option value="">-select a school-</option>
                  {Object.keys(schools).map((school, index) => (
                    <option key={index} value={school}>{school}</option>
                  ))}
                </select>
              </div>

              {selectedSchool && (
                <div className="form-group">
                  <label htmlFor="department-select">Select Department:</label>
                  <select 
                    id="department-select"
                    value={selectedDepartment}
                    onChange={handleDepartmentChange}
                  >
                    <option value="">-select a department-</option>
                    {schools[selectedSchool].map((department, index) => (
                      <option key={index} value={department}>{department}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="document-display">
                {selectedFiles.length > 1 && (
                  <button 
                    type="button" 
                    className="scroll-button" 
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                  >
                    &lt;
                  </button>
                )}

                <div className="document-preview">
                  {selectedFiles.length > 0 && (
                    <>
                      <img 
                        src={fileIcons[selectedFiles[currentIndex].type]} 
                        alt="Document Icon" 
                        className="document-icon"
                      />
                      <h4 className="document-preview-title">{selectedFiles[currentIndex].name}</h4>

                      <div>
                        <textarea
                          placeholder="Enter document description"
                          value={fileDetails[currentIndex]?.description || ''}
                          onChange={handleDescriptionChange}
                        />
                      </div>

                      <div className="document-level-section">
                        <h4>Select Document Level</h4>
                        <div className="document-level-grid">
                          {levels.map((level, index) => (
                            <div key={index}>
                              <input 
                                type="checkbox" 
                                id={level} 
                                value={level}
                                checked={fileDetails[currentIndex]?.levels.includes(level) || false}
                                onChange={handleLevelChange}
                              />
                              <label htmlFor={level}>{level}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="document-type-section">
                        <h4 style={{marginBottom: '10px'}}>Document Type</h4>
                        <div>
                          <input 
                            type="checkbox" 
                            id="test-paper" 
                            checked={fileDetails[currentIndex]?.isTestPaper || false}
                            onChange={handleTestPaperChange}
                          />
                          <label htmlFor="test-paper">Past Test Paper</label>
                        </div>
                        <div>
                          <input 
                            type="checkbox" 
                            id="course-content" 
                            checked={fileDetails[currentIndex]?.isCourseContent || false}
                            onChange={handleCourseContentChange}
                          />
                          <label htmlFor="course-content">Course Content</label>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {selectedFiles.length > 1 && (
                  <button 
                    type="button" 
                    className="scroll-button" 
                    onClick={handleNext}
                    disabled={currentIndex === selectedFiles.length - 1}
                  >
                    &gt;
                  </button>
                )}
              </div>

              <div className="modal-actions">
                <button type="submit">Upload</button>
                <button onClick={handleCloseModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;
