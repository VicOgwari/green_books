import React, { useState, ChangeEvent, FormEvent } from 'react';
import './Publisher.css';

interface FileDetails {
  school: string;
  department: string;
  description: string;
  levels: string[];
  isTestPaper: boolean;
  isCourseContent: boolean;
}

const Publisher1: React.FC = () => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileDetails, setFileDetails] = useState<FileDetails[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  const levels = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Masters', 'PhD'];
  const schools: Record<string, string[]> = {
    Business: ['A', 'B', 'C'],
    Engineering: ['D', 'E', 'F', 'G'],
    Medicine: [],
    Law: [],
    Economics: []
  };

  const fileIcons: Record<string, string> = {
    'application/pdf': 'pdf-icon.png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx-icon.png',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx-icon.png',
    'application/vnd.ms-powerpoint': 'pptx-icon.png'
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(file => Object.keys(fileIcons).includes(file.type));
    if (files.length > 0) {
      setSelectedFiles(files);
      setFileDetails(files.map(() => ({
        school: '',
        department: '',
        description: '',
        levels: [],
        isTestPaper: false,
        isCourseContent: false,
      })));
      setCurrentIndex(0);
      setShowModal(true);
    } else {
      alert('Select a document (PDF or MS Office documents)');
    }
  };

  const handleLevelChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { value, checked } = e.target;
    const updatedFileDetails = [...fileDetails];
    if (checked) {
      updatedFileDetails[currentIndex].levels.push(value);
    } else {
      updatedFileDetails[currentIndex].levels = updatedFileDetails[currentIndex].levels.filter(level => level !== value);
    }
    setFileDetails(updatedFileDetails);
  };

  const handleDescriptionChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].description = e.target.value;
    setFileDetails(updatedFileDetails);
  };

  const handleTestPaperChange = (e: ChangeEvent<HTMLInputElement>) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isTestPaper = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isCourseContent = false;
    }
    setFileDetails(updatedFileDetails);
  };

  const handleCourseContentChange = (e: ChangeEvent<HTMLInputElement>) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isCourseContent = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isTestPaper = false;
    }
    setFileDetails(updatedFileDetails);
  };

  const handleFileSelection = () => {
    document.getElementById('file-input')?.click();
    alert('Remember to read the whole page.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (selectedFiles.length === 0 || !selectedSchool || !selectedDepartment) {
      alert('School or department details missing.');
      return;
    }

    if (fileDetails[currentIndex].description === '' || fileDetails[currentIndex].levels.length === 0) {
      alert('Fill in all sections.');
      return;
    }

    const formData = new FormData();
    selectedFiles.forEach((file, index) => {
      formData.append('files', file);
      formData.append(`description_${index}`, fileDetails[index].description);
      formData.append(`levels_${index}`, fileDetails[index].levels.join(', '));
      formData.append(`isTestPaper_${index}`, String(fileDetails[index].isTestPaper));
      formData.append(`isCourseContent_${index}`, String(fileDetails[index].isCourseContent));
      formData.append(`school_${index}`, selectedSchool);
      formData.append(`department_${index}`, selectedDepartment);
    });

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

  const handleSchoolChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const updatedFileDetails = [...fileDetails];
    const school = e.target.value;
    updatedFileDetails[currentIndex].school = school;
    setSelectedSchool(school);
    setSelectedDepartment(''); // Reset department when school changes
  };

  const handleDepartmentChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedDepartment(e.target.value);
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].department = e.target.value;
    setFileDetails(updatedFileDetails);
  };

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => Math.max(prevIndex - 1, 0));
  };

  const handleNext = () => {
    setCurrentIndex((prevIndex) => Math.min(prevIndex + 1, selectedFiles.length - 1));
  };

  return (
    <div className="publisher-container">
            <div className="publisher-overlay">
                <h1 className="publisher-title">Become a Publisher on Green Books</h1>
                <p className="publisher-text">
                    Help digitize the university curriculum by publishing lecture notes, course materials, 
                    and research papers. Your contributions will not only support the learning of future students and researchers but also help in the global effort of forest conservation.
                </p>
                <button className="publish-button" onClick={() => document.getElementById('file-input')!!.click()}>Start Publishing</button>
                <input
                    id='file-input'
                    style={{display: 'none'}}
                    accept='.pdf, .pptx, .ppt, .xlsx, .xls, .docx, .doc'
                    type='file'
                    multiple
                    onChange={handleFileChange}
                />
            </div>

            <div className="publisher-features">
                <div className="feature-box">
                    <i className="feature-icon fas fa-book"></i>
                    <p>Digitize Your Curriculum</p>
                </div>
                <div className="feature-box">
                    <i className="feature-icon fas fa-leaf"></i>
                    <p>Earn Carbon Footprints</p>
                </div>
                <div className="feature-box">
                    <i className="feature-icon fas fa-file-alt"></i>
                    <p>Preserve Knowledge</p>
                </div>
            </div>

            <section className="manuscript-section">
                <h2>Original Documents</h2>
                <p className="manuscript-text">
                    Take comprehensive personal notes during your lecture sessions. At the end of the semester, scan and publish your complete manuscript to create original documents that you fully own the rights to. By contributing these "Original Documents," you not only assist others in their studies but also help protect forests by reducing paper use.
                </p>
            </section>

            <div className="publisher-footer">
                <h2>Let your imagination soar!</h2>
                <p>This section is dedicated to creative writing. 
                  Literature is a major key in any strong civilization and 
                  we see it fit to encourage creative writing by providing you with a white canvas for you to paint with
                  perspective, from scratch. You may not know what you are capable of :)  </p>
                  
                <button className="contribute-button">Begin</button>
            </div>

            <video className="publisher-background-video" autoPlay loop muted>
                <source src="your-background-video.mp4" type="video/mp4" />
            </video>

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

        <div style={{display: 'flex', flexDirection: 'row'}}>
            {
            selectedFiles.length > 1 && (
                  <button 
                    type="button" 
                    className="scroll-button" 
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                  >
                    &lt;
                  </button>
                )
            }

            <h1 style={{color: 'black', width: '80vh', justifyContent: 'center'}}>{selectedFiles[currentIndex].name}</h1>

            {
            selectedFiles.length > 1 && (
                  <button 
                    type="button" 
                    className="scroll-button" 
                    onClick={handleNext}
                    disabled={currentIndex === selectedFiles.length - 1}
                  >
                    &gt;
                  </button>
                )
            }
        </div>
            

            <form onSubmit={handleSubmit}>
              <div className="form-group" style={{marginBottom: '25px'}}>
                <h3 style={{color: 'white'}}>Select School:</h3>
                <p style={{color: 'tomato'}}>Note: You can only publish in one school at a time. </p>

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
                  <h3 style={{color: 'white'}}>Select Department:</h3>
                  <select 
                    id="department-select"
                    value={fileDetails[currentIndex].department}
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
                

                <div className="document-preview">
                  {selectedFiles.length > 0 && (
                    <>
                      <img 
                        src={fileIcons[selectedFiles[currentIndex].type]} 
                        alt="icon" 
                        className="document-icon"
                      />
                        <h4 style={{color: 'white'}}> Describe the Document </h4>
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
                      <div style={{display: 'flex', flexDirection: 'row'}}>
            {
                    selectedFiles.length > 1 && (
                        <button 
                            type="button" 
                            className="scroll-button" 
                            onClick={handlePrev}
                            disabled={currentIndex === 0}
                        >
                            &lt;
                        </button>
                        )
                    }

                    <div style={{width: '65vh'}}>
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

                    {
                    selectedFiles.length > 1 && (
                        <button 
                            type="button" 
                            className="scroll-button" 
                            onClick={handleNext}
                            disabled={currentIndex === selectedFiles.length - 1}
                        >
                            &gt;
                        </button>
                        )
                    }
                </div>
                        
                      </div>
                    </>
                  )}
                </div>

               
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

export default Publisher1;
