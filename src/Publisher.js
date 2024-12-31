import React, { useState } from 'react';
import { storage } from './friebaseConfig';
import ProgressBar from './ProgressBar';
// import './DocumentUpload.css'; 

const Publisher = () => {
  const [fileDetails, setFileDetails] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState([]); // Array of selected files
  const [uploadProgress, setUploadProgress] = useState([]); // Array to store progress for each file
  const [completedFiles, setCompletedFiles] = useState([]); // Track dismissed files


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

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files).filter(file =>
      Object.keys(fileIcons).includes(file.type)
    );
  
    if (files.length > 0) {
      const updatedFileDetails = await Promise.all(files.map(async (file) => {
        const hash = await calculateFileHash(file); // Calculate file hash
        return {
          description: '',
          levels: [],
          isTestPaper: false,
          isCourseContent: false,
          fileHash: hash // Store file hash
        };
      }));
  
      setSelectedFiles(files);
      setUploadProgress([]); // Reset progress on new selection
      setFileDetails(updatedFileDetails); // Set file details with hashes included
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

    if(fileDetails[currentIndex].description === "" || fileDetails[currentIndex].levels.length === 0){
      alert('Fill in all sections.')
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
    const updatedFileDetails = [...fileDetails]
    const school = e.target.value
    updatedFileDetails[currentIndex].school = school
    setSelectedSchool(school)
    setSelectedDepartment('') // Reset department when school changes
  }

  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value)
    const updatedFileDetails = [...fileDetails]
    updatedFileDetails[currentIndex].department = e.target.value
  }

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => Math.max(prevIndex - 1, 0));
  };

  const handleNext = () => {
    setCurrentIndex((prevIndex) => Math.min(prevIndex + 1, selectedFiles.length - 1));
  };

  const handleUpload = () => {
    e.preventDefault();
    console.log('hit');
    if (selectedFiles.length === 0 || !selectedSchool || !selectedDepartment) {
      alert('Please select at least one file, choose a school, and select a department.');
      return;
    }

    if(fileDetails[currentIndex].description === "" || fileDetails[currentIndex].levels.length === 0){
      alert('Fill in all sections.')
      return;
    }

    selectedFiles.forEach((file, index) => {

      const { fileHash } = fileDetails[index];
      // Function to check MongoDB for existing files with the same hash
    const checkDuplicate = async () => {
      const response = await fetch(`/api/check-duplicate?fileHash=${fileHash}`);
      const isDuplicate = await response.json();
      return isDuplicate;
    };

    checkDuplicate().then(isDuplicate => {
      if (!isDuplicate) {
        // Proceed with upload if no duplicate is found
        // Create a reference for the file inside "library-documents"
        //const fileRef = ref(documentStorage, `library-documents/${file.name}`);
        const storageRef = ref(storage, `library-document-uploads/${file.name}-${Date.now()}`);
        const uploadTask = uploadBytesResumable(storageRef, file);
    
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadProgress((prevProgress) => {
              const updatedProgress = [...prevProgress];
              updatedProgress[index] = { fileName: file.name, progress: Math.round(progress) };
              return updatedProgress;
            });
          },
          (error) => {
            console.error("Upload error:", error);
            alert(`Failed to upload ${file.name}`);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              saveMetadataToMongoDB(file, index, downloadURL, fileHash); // Save metadata once file is uploaded
            } catch (error) {
              console.error(`Error fetching download URL for ${file.name}:`, error);
            }
          },
          
        );
      } else {
        console.log(`Duplicate file detected for ${file.name}, skipping upload.`);
      }
    });
      


    });
  };
  
  const saveMetadataToMongoDB = async (file, index, downloadURL, fileHash) => {
    const formData = new FormData();
    formData.append('files', file);
    formData.append('fileHash', fileHash);
    formData.append('description', fileDetails[index].description);
    formData.append('levels', fileDetails[index].levels);
    formData.append('isTestPaper', fileDetails[index].isTestPaper);
    formData.append('isCourseContent', fileDetails[index].isCourseContent);
    formData.append('school', selectedSchool);
    formData.append('department', selectedDepartment);
    formData.append('fileUrl', downloadURL); // Store download URL for later access
  
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
  
      if (response.ok) {
        console.log(`${file.name} metadata saved successfully`);
        alert('Documents uploaded successfully');
        setSelectedFiles([]);
        setFileDetails([]);
        setSelectedSchool('');
        setSelectedDepartment('');
        setShowModal(false);
      } else {
        console.error(`Failed to save metadata for ${file.name}`);
      }
    } catch (error) {
      console.error(`Error saving metadata for ${file.name}:`, error);
    }
  };
  
  
  const calculateFileHash = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  };
  

  const handleDismiss = (fileName) => {
    setCompletedFiles((prev) => [...prev, fileName]);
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

            <h2 className="document-preview-title">{selectedFiles[currentIndex].name}</h2>
            <form onSubmit={handleUpload}>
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
                        alt="icon" 
                        className="document-icon"
                      />
                        <h4> Describe the Document </h4>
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

      {uploadProgress
        .filter(({ fileName }) => !completedFiles.includes(fileName)) // Show only files not dismissed
        .map(({ fileName, progress }, index) => (
          <ProgressBar
            key={fileName}
            fileName={fileName}
            progress={progress}
            onDismiss={() => handleDismiss(fileName)}
          />
      ))}
    </div>
  );
};

export default Publisher;
