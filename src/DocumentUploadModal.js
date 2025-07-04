import React, { useState, useRef, useEffect } from 'react';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './friebaseConfig';
import { jwtDecode } from "jwt-decode";
import axios from 'axios';
import './DocumentUploadModal.css';

const DocumentUploadModal = ({
  selectedFiles,
  school,
  departments,
  schoolToIndexMap,
  modalShow,
  details
}) => {
  const topRef = useRef(null);
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fileDetails, setFileDetails] = useState(details);
  const [showModal, setShowModal] = useState(modalShow);
  const [selectedSchool, setSelectedSchool] = useState(school);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [uploadProgress, setUploadProgress] = useState([]); // Array to store progress for each file
  const [uploading, setUploading] = useState(false); // New state for tracking upload progress
  const [fileUrl, setFileUrl] = useState('');
  const [loadingDesc, setLoadingDesc] = useState(false);
  const [description, setDescription] = useState('');
  const [aiReplacedDescription, setAiReplacedDescription] = useState(new Array(selectedFiles.length).fill(false));
  const [aiOverrodeDesc, setAiOverrodeDesc] = useState(false);
  const [userOriginalDesc, setUserOriginalDesc] = useState('');
  const [uploadResults, setUploadResults] = useState([]); // holds uploaded file info
  const [finalizing, setFinalizing] = useState(false);
  const [useAiDesc, setUseAiDesc] = useState(false);
  const [mime, setMime] = useState(true);


  const TRIGGER = process.env.REACT_APP_TRIGGER;


  useEffect(() => {
    const token = localStorage.getItem('token');
    const userName = localStorage.getItem('userName');

    if (userName) {
      setUserName(userName);
    }
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded.userId);
    }
  }, [])

  const departmentList = departments[schoolToIndexMap[school]] || [];
  const levels = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Masters', 'PhD'];

  // const handleFileChange = async (e) => {
  //   const files = Array.from(e.target.files).filter(file =>
  //     Object.keys(fileIcons).includes(file.type)
  //   );
  
  //   if (files.length > 0) {
  //     const updatedFileDetails = await Promise.all(files.map(async (file) => {
  //       const hash = await calculateFileHash(file); // Calculate file hash
  //       return {
  //         description: '',
  //         levels: [],
  //         isTestPaper: false,
  //         isCourseContent: false,
  //         backgroundColor: '',
  //         coverArt: '',
  //         fileHash: hash // Store file hash
  //       };
  //     }));
  
  //     setSelectedFiles(files);
  //     setUploadProgress([]); // Reset progress on new selection
  //     setFileDetails(updatedFileDetails); // Set file details with hashes included
  //     setCurrentIndex(0); // Reset to first file
  //     setShowModal(true);
  //   } else {
  //     alert('Try again.');
  //   }
  // };

  const fileIcons = {
    'application/pdf': 'pdf-icon.png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx-icon.png',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx-icon.png',
    'application/vnd.ms-powerpoint': 'pptx-icon.png'
  };

  const calculateFileHash = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  };


  const handleUndoAI = () => {
    setAiOverrodeDesc(false);
    setDescription(userOriginalDesc);

    const updated = [...fileDetails];
    updated[currentIndex].description = userOriginalDesc;
    setFileDetails(updated);
  };


  const saveMetadataToMongoDB = async (file, index, downloadURL, coverUrl, fileHash) => {
    // Create a JavaScript object to hold the data
    const token = localStorage.getItem('token');
    const institution = localStorage.getItem('university');

    const metadata = {
      publisherId: userId,
      publisher: userName,
      institution: institution,
      title: file.name,
      fileHash: fileHash,
      description: fileDetails[index].description,
      levels: fileDetails[index].levels,
      backgroundColor: fileDetails[index].backgroundColor,
      isTestPaper: fileDetails[index].isTestPaper,
      isCourseContent: fileDetails[index].isCourseContent,
      school: selectedSchool,
      department: selectedDepartment,
      fileUrl: downloadURL, // Store download URL for later access
      coverArt: coverUrl,
      type: 'book',
      token
    };
  
    try {
      const response = await axios.post(`${TRIGGER}/api/documents`, metadata, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
  
      console.log("Metadata:", metadata);
  
      if (response.status === 200 || response.status === 201) {
        console.log(`${file.name} metadata saved successfully`);
        alert('Documents uploaded successfully');
        selectedFiles = [];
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

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Save the image file to the document details
      const updatedFileDetails = [...fileDetails]
      updatedFileDetails[currentIndex].coverArt = file;
      setFileDetails(updatedFileDetails);    
    }
  };

  const handleBackgroundColorChange = () => {
    const newColor = getRandomColor();
    const updatedFileDetails = [...fileDetails]
    updatedFileDetails[currentIndex].backgroundColor = newColor;
    setFileDetails(updatedFileDetails);
      
  };

  function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  const handleUpload = async (e) => {
    e.preventDefault();
  
    // Check if there are any selected files and that school and department have been chosen
    if (selectedFiles.length === 0 || !selectedSchool) {
      alert('Please select files and fill in all school and department details.');
      return;
    }
  
     if (uploading) {
      alert('Upload in progress, please wait.');
      return;
    }

    // Check each file's details to ensure no section is missing
    for (let i = 0; i < selectedFiles.length; i++) {
      const fileDetail = fileDetails[i];
      
      if (
        !fileDetail.description || !fileDetail.department ||
        fileDetail.description.trim() === "" ||
        fileDetail.department.trim() === "" ||
        !fileDetail.levels || 
        fileDetail.levels.length === 0 ||
        (!fileDetail.isTestPaper && !fileDetail.isCourseContent)
      ) {
        alert(`Please complete all details for file "${selectedFiles[i].name}" before uploading.`);
        return;
      }
    }
  
    
    selectedFiles.forEach((file, index) => {
      const { fileHash } = fileDetails[index];
        // Function to check MongoDB for existing files with the same hash
      const checkDuplicate = async () => {
        const response = await fetch(`${TRIGGER}/api/check-duplicate?fileHash=${fileHash}`);
        if (!response.ok) {
          const errorText = await response.text(); // Get the response as text
          console.error('Error fetching duplicate check:', errorText);
          throw new Error('Failed to check for duplicates');
        }
        
        const isDuplicate = await response.json();
        console.log(`Duplicate test for: ${file.name}`, isDuplicate);
        return isDuplicate;
      };
  
      checkDuplicate().then(isDuplicate => {
        if (!isDuplicate) {
          // Proceed with upload if no duplicate is found
          // Create a reference for the file inside "library-documents"
          //const fileRef = ref(documentStorage, `library-documents/${file.name}`);
          const isPdf = file.type === 'application/pdf';

          if (!isPdf) {
            setUseAiDesc(false);
            setMime(false);
            alert("Only PDF files are supported for description.");
            return;
          }

          const metadata = {
            contentType: file.type
          };

          const storageRef = ref(storage, `library-document-uploads/${file.name}-${Date.now()}`);
          const uploadTask = uploadBytesResumable(storageRef, file, metadata);          
      
          uploadTask.on(
            "state_changed",
            (snapshot) => {
              setUploading(true);
              // setShowModal(false);
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              setUploadProgress((prevProgress) => {
                const updatedProgress = [...prevProgress];
                updatedProgress[index] = { fileName: file.name, progress: Math.round(progress) };
                return updatedProgress;
              });
            },
            (error) => {
              setUploading(false);
              console.error("Upload error:", error);
              alert(`Failed to upload ${file.name}`);
            },
            
            async () => {
              try {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                setUploading(false);
                if(fileDetails[index].coverArt){
                  const storageRef1 = ref(storage, `document-cover-art/${file.name}-${Date.now()}`);
                  const uploadTask1 = uploadBytesResumable(storageRef1, fileDetails[index].coverArt);
                  uploadTask1.on("state_changed", (snapshot) => {
      
                  }, (error) => {
                    setUploading(false);
                    console.error("Cover art error:", error);
                    alert(`Cover art upload failure: ${file.name}`);
                  }, 
                  async () => {
                    try {
                      const coverURL = await getDownloadURL(uploadTask1.snapshot.ref);
                      setUploading(false);
                      try {
                        // 🔥 Get AI-generated description
                        const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, {
                          fileUrl: downloadURL
                        });

                        const aiDescription = aiRes.data.description;

                        // 📝 Update description for the file
                        if (aiDescription && aiDescription.trim() !== "") {
                          setUserOriginalDesc(fileDetails[currentIndex].description || ""); // store user version
                          setAiOverrodeDesc(true);
                          setDescription(aiDescription);

                          const updated = [...fileDetails];
                          updated[currentIndex].description = aiDescription;
                          setFileDetails(updated);
                        }


                        setUploadResults(prev => [
                          ...prev,
                          {
                            file,
                            index,
                            downloadURL,
                            coverURL: coverURL || "",
                            fileHash
                          }
                        ]);

                        // saveMetadataToMongoDB(file, index, downloadURL, coverURL, fileHash);
                        setUploading(false);
                      } catch (descErr) {
                        console.error("❌ AI description fetch failed:", descErr);
                        setUploading(false);
                        alert("Failed to generate document description.");
                      }
                      // saveMetadataToMongoDB(file, index, downloadURL, coverURL, fileHash); // Save metadata once file is uploaded
                      // setUploading(false);
                    } catch (error) {
                      console.error(`Error fetching cover art URL for ${file.name}:`, error);
                    }
                  },)
                } else {
                  try {
                    // 🔥 Get AI-generated description
                    const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, {
                      fileUrl: downloadURL
                    });

                    const aiDescription = aiRes.data.description;

                    if (aiDescription && aiDescription.trim() !== "") {
                      setUserOriginalDesc(fileDetails[currentIndex].description || ""); // store user version
                      setAiOverrodeDesc(true);
                      setDescription(aiDescription);

                      const updated = [...fileDetails];
                      updated[currentIndex].description = aiDescription;
                      setFileDetails(updated);
                    }

                    setUploadResults(prev => [
                      ...prev,
                      {
                        file,
                        index,
                        downloadURL,
                        coverURL: "",
                        fileHash
                      }
                    ]);

                    // 🧾 Proceed to save metadata
                    // saveMetadataToMongoDB(file, index, downloadURL, "", fileHash);
                    setUploading(false);
                  } catch (descErr) {
                    console.error("❌ AI description fetch failed:", descErr);
                    alert("Failed to generate document description.");
                  }
                  // saveMetadataToMongoDB(file, index, downloadURL, "", fileHash); // Save metadata once file is uploaded
                  // setUploading(false);
                }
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

  const handleFinalizeUpload = async () => {
  setFinalizing(true);

  try {
    for (const result of uploadResults) {
      await saveMetadataToMongoDB(
        result.file,
        result.index,
        result.downloadURL,
        result.coverURL,
        result.fileHash
      );
    }

    alert("✅ All documents finalized and saved!");
    setUploadResults([]); // reset
    setShowModal(false);
  } catch (err) {
    console.error("❌ Finalizing failed:", err);
    alert("Something went wrong while saving to database.");
  } finally {
    setFinalizing(false);
  }
};

  const handleAiCheckboxChange = (e) => {
    if (mime) {
      const checked = e.target.checked;
      setUseAiDesc(checked);

      const updated = [...fileDetails];
      updated[currentIndex].description = checked ? "To be described by GB AI..." : "";
      setDescription(updated[currentIndex].description);
      setFileDetails(updated);
    }else {
      alert("Only PDF files are supported for AI description.");
      e.target.checked = false; // Uncheck the box if not a PDF
      setUseAiDesc(false);
    }
  };


  const handleLevelChange = (e) => {
    const {value, checked} = e.target
    const updatedFileDetails = [...fileDetails]
    if(checked){
        updatedFileDetails[currentIndex].levels.push(value)
    }else{
        updatedFileDetails[currentIndex].levels =
            updatedFileDetails[currentIndex].levels.filter(level => level !== value)
    }
    setFileDetails(updatedFileDetails)
  }

  const handleDescriptionChange = (e) => {
    const newDesc = e.target.value;

    const updated = [...fileDetails];
    updated[currentIndex].description = newDesc;
    setFileDetails(updated);

    // Once user types, remove the AI override state
    if (aiOverrodeDesc) {
      setAiOverrodeDesc(false);
    }
  };


  const handleTestPaperChange = (e) => {
    const updatedFileDetails = [...fileDetails]
    updatedFileDetails[currentIndex].isTestPaper = e.target.checked
    if(e.target.checked){
        updatedFileDetails[currentIndex].isCourseContent = false
    }
    setFileDetails(updatedFileDetails)
  }

  const handleCourseContentChange = (e) => {
    const updatedFileDetails = [...fileDetails]
    updatedFileDetails[currentIndex].isCourseContent = e.target.checked
    if(e.target.checked){
        updatedFileDetails[currentIndex].isTestPaper = false
    }
    setFileDetails(updatedFileDetails)
  }

  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value)
    const updatedFileDetails = [...fileDetails]
    updatedFileDetails[currentIndex].department = e.target.value
  }

  const handleCloseModal = () => {
    setShowModal(false)
    selectedFiles = []
    setFileDetails([])
    setSelectedSchool('')
    setSelectedDepartment('')
  }

  const scrollToTop = () => {
        topRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

  const handlePrev = () => {
    scrollToTop();
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  };
  const handleNext = () => {
    scrollToTop();
    setCurrentIndex((prev) => Math.min(prev + 1, selectedFiles.length - 1));
  };

  if (!showModal || selectedFiles.length === 0) return null;

  return (
    <div className="document-upload-modal">
      <div className="modal">
        <div className="modal-content">
          <button className="close-button" onClick={handleCloseModal}>
            &times;
          </button>
          
          <div ref={topRef}></div>

          <form onSubmit={handleUpload}>
            <div style={{marginBottom: '25px', width: '100%', alignItems: 'center'}}>
              <h3 style={{color: 'white', backgroundColor: 'black', padding: '10px'}}>{selectedFiles[currentIndex].name}</h3>
              <p style={{color: 'aquamarine'}}>Note: All selected documents are published in one school at a time.</p>

            

              <h2 htmlFor="school-select" style={{color: 'white', marginTop: '20px'}}>Select School:</h2>
              <div className='form-group'>
              <select value={school} disabled>
                <option>{school}</option>
              </select>

                {selectedSchool && (
                  <div>
                    <h3 htmlFor="department-select" style={{color: 'white', marginTop: '30px', marginBottom: '7px'}}>Select Department:</h3>
                    <select 
                      id="department-select"
                      value={fileDetails[currentIndex].department}
                      onChange={handleDepartmentChange}
                    >
                      <option value="">-select a department-</option>
                      {departmentList.map((department, index) => (
                        <option key={index} value={department}>{department}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="document-display">
              <div className="document-preview">
                {selectedFiles.length > 0 && (
                  <>
                    <img 
                      src={fileIcons[selectedFiles[currentIndex].type]} 
                      alt="icon" 
                      className="document-icon"
                    />
                    <h4 style={{color: 'aquamarine'}}> {`Describe this document: "${selectedFiles[currentIndex].name}"`} </h4>
                    <div>
                      <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                        <input
                          type="checkbox"
                          checked={useAiDesc}
                          onChange={handleAiCheckboxChange}
                        />
                        Let Green Books describe this document
                      </label>
                      <textarea
                        placeholder="Enter document description (Try)"
                        value={fileDetails[currentIndex]?.description || ''}
                        onChange={handleDescriptionChange}
                        disabled={useAiDesc}
                        style={{
                          width: '100%',
                          height: '100px',
                          marginTop: '8px',
                          padding: '10px',
                          border: '1px solid #ccc',
                          borderRadius: '6px',
                          backgroundColor: useAiDesc ? '#f1f1f1' : '#fff',
                          color: useAiDesc ? '#666' : '#000',
                          resize: 'vertical'
                        }}
                      />

                      {loadingDesc && (
                        <p style={{ color: '#888', fontSize: '13px' }}>⏳ Generating description with AI...</p>
                      )}

                      {aiOverrodeDesc && !loadingDesc && (
                        <div style={{ marginTop: '6px' }}>
                          <p style={{ color: '#28a745', fontSize: '13px', margin: 0 }}>
                            ✅ Auto-generated by AI
                          </p>
                          <button onClick={handleUndoAI} style={{
                            marginTop: '4px',
                            background: '#f0f0f0',
                            color: '#333',
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            padding: '4px 8px',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}>
                            Undo AI Description
                          </button>
                        </div>
                      )}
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

                    <h4 style={{marginBottom: '5px', color: 'white', marginTop: '10px'}}>Document Type</h4>
                    <div className="document-type-section">
                      <div style={{display: 'flex', flexDirection: 'row', width: '80%', marginLeft: '35px'}}>
                        <div style={{flex: '1'}}>
                          <input 
                            type="checkbox" 
                            id="test-paper" 
                            checked={fileDetails[currentIndex]?.isTestPaper || false}
                            onChange={handleTestPaperChange}
                          />
                          <label htmlFor="test-paper">Past Test Paper</label>
                        </div>
                        <div style={{flex: '1'}}>
                          <input 
                            type="checkbox" 
                            id="course-content" 
                            checked={fileDetails[currentIndex]?.isCourseContent || false}
                            onChange={handleCourseContentChange}
                          />
                          <label htmlFor="course-content">Course Content</label>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Document preview image selection */}
            <div>
              
              {fileDetails[currentIndex].coverArt && (
                <div className="">
                  <img 
                  src={URL.createObjectURL(fileDetails[currentIndex].coverArt)} 
                  alt="Preview" style={{ width: '100px', height: '100px', marginTop: '10px' }} 
                  />
                </div>
              )}

            <h4>Cover art:</h4>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleImageUpload} 
              />
            </div>

            {/* Background color button */}
            <button 
                type="button" 
                onClick={handleBackgroundColorChange} 
                style={{ 
                  backgroundColor: fileDetails[currentIndex].backgroundColor,
                  color: '#fff', padding: '10px', border: 'none', cursor: 'pointer' }}
              >
                Change Background Color
              </button>

            <div className="modal-actions">
              <button onClick={handleCloseModal}>Cancel</button>
              {selectedFiles.length > 1 && (
                <button 
                  type="button" 
                  style={currentIndex === 0 ? {backgroundColor : '#eee'} : {backgroundColor : '#0e0e0e'}}
                  onClick={handlePrev}
                  disabled={currentIndex === 0}
                >
                  Prev
                </button>
              )}

              <p>{`${currentIndex + 1} of ${selectedFiles.length}`}</p>

              {selectedFiles.length > 1 && (
                <button 
                  type="button" 
                  onClick={handleNext}
                  style={currentIndex === selectedFiles.length - 1 ? {backgroundColor : '#eee'} : {backgroundColor : '#0e0e0e'}}
                  disabled={currentIndex === selectedFiles.length - 1}
                >
                  Next
                </button>
              )}
      
              <button type="submit">Upload</button>

              {uploadResults.length > 0 && (
                <button
                  type="button"
                  onClick={handleFinalizeUpload}
                  disabled={finalizing}
                  style={{
                    backgroundColor: finalizing ? "#999" : "#28a745",
                    color: "#fff",
                    padding: "10px 15px",
                    marginLeft: "10px",
                    border: "none",
                    cursor: "pointer",
                    borderRadius: "4px"
                  }}
                >
                  {finalizing ? "Finalizing..." : "Finalize & Save"}
                </button>
              )}

            </div>

            
          </form>
        </div>
      </div>
    </div>
  );
};

export default DocumentUploadModal;
