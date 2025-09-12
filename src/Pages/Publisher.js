import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBook, faFileAlt, faLeaf } from '@fortawesome/free-solid-svg-icons';
import { jwtDecode } from "jwt-decode";
import axios from 'axios';
import SignIn from '../Auth/SignIn';
import ProgressBar from '../ProgressBar';
import { Modal, Box, TextField, Button } from '@mui/material';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../friebaseConfig';
import VideoUploadModal from '../VideoUploadModal';
import './Publisher.css';

const Publisher = () => {
  const fileInputRef = useRef(null);
  const [fileType, setFileType] = useState(''); 
  const [fileDetails, setFileDetails] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [applyToAll, setApplyToAll] = useState(false);
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalOpen1, setIsModalOpen1] = useState(false);
  const [isSignedIn, setSignedIn] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState([]); // Array of selected files
  const [uploadProgress, setUploadProgress] = useState([]); // Array to store progress for each file
  const [completedFiles, setCompletedFiles] = useState([]); // Track dismissed files
  const [uploading, setUploading] = useState(false); // New state for tracking upload progress
  const [previewImage, setPreviewImage] = useState(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const [customInstitution, setCustomInstitution] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [mime, setMime] = useState(true);
  const [useAiDesc, setUseAiDesc] = useState(false);
  const [aiOverrodeDesc, setAiOverrodeDesc] = useState(false);
  const [userOriginalDesc, setUserOriginalDesc] = useState('');
  const [loadingDesc, setLoadingDesc] = useState(false);
  const [description, setDescription] = useState('');
  const [uploadResults, setUploadResults] = useState([]); // holds uploaded file info
  const [finalizing, setFinalizing] = useState(false);
  const [finalize, setFinalize] = useState(false);


  const universities = [
    "Harvard University",
    "Stanford University",
    "MIT",
    "None of the above"
  ];
  

  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const topRef = useRef(null); 
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userName = localStorage.getItem('userName');

    if (userName) {
      setUserName(userName);
    }
    if (token) {
      setSignedIn(true)
      const decoded = jwtDecode(token);
      setUserId(decoded.userId);
    }
  }, [])

  const levels = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Masters', 'PhD'];

  const schoolToIndexMap = {
    "Agriculture & Enterprise Development": 0,
    "Applied Human Sciences": 1,
    "Business": 2,
    "Economics": 3,
    "Education": 4,
    "Engineering & Technology": 5,
    "Environmental Studies": 6,
    "Hospitality & Tourism": 7,
    "Humanities & Social Sciences": 8,
    "Law": 9,
    "Medicine": 10,
    "Public Health": 11,
    "Pure & Applied Sciences": 12,
    "Visual & Performing Art": 13,
    "Confucius Institute": 14,
    "Peace & Security Studies": 15,
    "Creative Arts, Film & Media Studies": 16,
    "Architecture": 17
  };

  const [departments] = useState([
    ["Agribusiness management & trade", "Agricultural resource management", "Agricultural science & technology"],
    ["Community resource management & extension", "Fashion design & marketing", "Food, nutrition & dietetics", "Recreation management & exercise science", "Physical and health education"],
    ["Management science", "Accounting & finance", "Business administration"],
    ["Applied economics", "Econometrics & statistics", "Economic theory"],
    ["Educational foundations", "Early childhood studies", "Educational communication & technology", "Education management, policy & curriculum studies", "Educational psychology", "Library & information science", "Special needs education"],
    ["Civil engineering", "Electrical & electronics engineering", "Mechanical engineering", "Energy technology", "Gas & petroleum engineering", "Computing & information technology"],
    ["Environmental education", "Environmental planning & development", "Environmental science", "Environmental studies & community development"],
    ["Hospitality management", "Tourism management"],
    ["English & linguistics", "Foreign Languages", "Literature", "Psychology", "Sociology", "Philosophy & religious studies", "History, archaeology & political studies", "Gender & development studies", "Geography", "Swahili & African languages", "Public policy & administration"],
    ["Private law", "Public law", "Criminal law", "Constitutional law", "Civil law", "Administrative law"],
    ["Human anatomy", "Medical physiology", "Medicine, therapeutics, dermatology & psychiatry", "Obstetrics & gynecology", "Paediatrics & child health", "Pathology", "Surgery & orthopaedics", "Nursing sciences", "Pharmacy & complementary(Alternative medicine)", "Medical laboratory science"],
    ["Health management & informatics", "Environmental & occupational health", "Community health", "Mental health"],
    ["Biochemistry & biotechnology", "Chemistry", "Physics", "Microbiology", "Mathematics", "Statistics & actuarial science", "Plant science(Botany)", "Zoology science"],
    ["Music & dance", "Fine art & design", "Theatre arts & film technology"],
    [],
    [],
    ["Film & theatre arts", "Communication & media studies"],
    ["Architecture & interior design", "Construction & real estate management", "Urban & environmental planning"],
    []
]);

  const departmentList = departments[schoolToIndexMap[selectedSchool]] || [];

  const fileIcons = {
    'application/pdf': 'pdf-icon.png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx-icon.png',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx-icon.png',
    'application/vnd.ms-powerpoint': 'pptx-icon.png'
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
      setUploadResults([]);
      setShowModal(false);
      window.location.reload();
    } catch (err) {
      console.error("❌ Finalizing failed:", err);
      alert("Something went wrong while saving to database.");
    } finally {
      setFinalizing(false);
    }
  };


  

  const handleCustomInstitutionChange = (e) => {
    setCustomInstitution(e.target.value);
  };

  const handleInstitutionChange = (e) => {
    setSelectedInstitution(e.target.value);
    if (e.target.value !== "None of the above") {
      setCustomInstitution(""); // Reset manual input when choosing a predefined university
    }
  };
  
  const openModal = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleTwitter = () => {
    window.location.href = '/twitter/oauth2';
    }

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

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    
    if (file && file.type.startsWith('video/')) { // Check if selected file is a video
      setSelectedVideoFile(file);
      setShowVideoModal(true); // Show modal to enter details
    } else {
      alert('Please select a valid video file.');
    }
  };

  const closeVideoModal = () => {
    setShowVideoModal(false);
    setSelectedVideoFile(null);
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
          backgroundColor: '',
          coverArt: '',
          useAiDesc: false,
          fileHash: hash // Store file hash
        };
      }));
  
      setSelectedFiles(files);
      setUploadProgress([]); // Reset progress on new selection
      setFileDetails(updatedFileDetails); // Set file details with hashes included
      setCurrentIndex(0); // Reset to first file
      setShowModal(true);
    } else {
      alert('Try again.');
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
      setDescription(newDesc);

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

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedFiles([])
    setFileDetails([])
    setSelectedSchool('')
    setSelectedDepartment('')
  }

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
    scrollToTop()
    setCurrentIndex((prevIndex) => Math.max(prevIndex - 1, 0))
  }

  const handleNext = () => {
    scrollToTop();

    setCurrentIndex((prev) => {
      const nextIndex = Math.min(prev + 1, selectedFiles.length - 1);

      // 🔹 Reset department (or other fields) for the *next* file
      if (nextIndex !== prev) {
        const updated = [...fileDetails];
        updated[nextIndex] = {
          ...updated[nextIndex],
          department: "",         // reset to default
          useAiDesc: true,     // reset AI desc checkbox
          // description: "",      // uncomment if you also want fresh description
          // levels: [],           // reset levels if needed
          isTestPaper: false,   // reset checkboxes if needed
          isCourseContent: false
        };
        setUseAiDesc(true);
        setFileDetails(updated);
      }

      return nextIndex;
    });
  };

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
        (!fileDetail.description || fileDetail.description.trim() === "") &&
        !fileDetail.useAiDesc // ✅ allow AI desc fallback
      ) {
        alert(`Please add a description for "${selectedFiles[i].name}" or enable AI description.`);
        return;
      }

      if (!fileDetail.department || fileDetail.department.trim() === "") {
        alert(`Please select a department for "${selectedFiles[i].name}".`);
        return;
      }

      if (!fileDetail.levels || fileDetail.levels.length === 0) {
        alert(`Please select at least one level for "${selectedFiles[i].name}".`);
        return;
      }

      if (!fileDetail.isTestPaper && !fileDetail.isCourseContent) {
        alert(`Please mark whether "${selectedFiles[i].name}" is a test paper or course content.`);
        return;
      }

    }
  
    
    // selectedFiles.forEach((file, index) => {
    //   const { fileHash } = fileDetails[index];
    //     // Function to check MongoDB for existing files with the same hash
    //   const checkDuplicate = async () => {
    //     const response = await fetch(`${TRIGGER}/api/check-duplicate?fileHash=${fileHash}`);
    //     if (!response.ok) {
    //       const errorText = await response.text(); // Get the response as text
    //       console.error('Error fetching duplicate check:', errorText);
    //       throw new Error('Failed to check for duplicates');
    //     }
        
    //     const isDuplicate = await response.json();
    //     console.log(`Duplicate test for: ${file.name}`, isDuplicate);
    //     return isDuplicate;
    //   };
  
    //   checkDuplicate().then(isDuplicate => {
    //     if (!isDuplicate) {
    //       // Proceed with upload if no duplicate is found
    //       // Create a reference for the file inside "library-documents"
    //       //const fileRef = ref(documentStorage, `library-documents/${file.name}`);
    //       const isPdf = file.type === 'application/pdf';

    //       if (!isPdf) {
    //         setUseAiDesc(false);
    //         setMime(false);
    //         alert("Only PDF files are supported for description.");
    //         return;
    //       }

    //       const storageRef = ref(storage, `library-document-uploads/${file.name}-${Date.now()}`);
    //       const uploadTask = uploadBytesResumable(storageRef, file);          
      
    //       uploadTask.on(
    //         "state_changed",
    //         (snapshot) => {
    //           setUploading(true);
    //           setShowModal(false);
    //           const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
    //           setUploadProgress((prevProgress) => {
    //             const updatedProgress = [...prevProgress];
    //             updatedProgress[index] = { fileName: file.name, progress: Math.round(progress) };
    //             return updatedProgress;
    //           });
    //         },
    //         (error) => {
    //           setUploading(false);
    //           console.error("Upload error:", error);
    //           alert(`Failed to upload ${file.name}`);
    //         },
    //         async () => {
    //           try {
    //             const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
    //             if(fileDetails[index].coverArt){
    //               const storageRef1 = ref(storage, `document-cover-art/${file.name}-${Date.now()}`);
    //               const uploadTask1 = uploadBytesResumable(storageRef1, fileDetails[index].coverArt);
    //               uploadTask1.on("state_changed", (snapshot) => {
      
    //               }, (error) => {
    //                 setUploading(false);
    //                 console.error("Cover art error:", error);
    //                 alert(`Cover art upload failure: ${file.name}`);
    //               }, 
    //               async () => {
    //                 try {
    //                   const coverURL = await getDownloadURL(uploadTask1.snapshot.ref);
    //                   setUploading(false);
    //                   try {
    //                     // 🔥 Get AI-generated description
    //                     const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, {
    //                       fileUrl: downloadURL
    //                     });

    //                     const aiDescription = aiRes.data.description;
    //                     const parsedText = aiRes.data.parsedText || "";

    //                     // 📝 Update description for the file
    //                     if (aiDescription && aiDescription.trim() !== "") {
    //                       setUserOriginalDesc(fileDetails[currentIndex].description || ""); // store user version
    //                       setAiOverrodeDesc(true);
    //                       setDescription(aiDescription);

    //                       const updated = [...fileDetails];
    //                       updated[currentIndex].description = aiDescription;
    //                       updated[currentIndex].parsedText = parsedText;
    //                       setFileDetails(updated);
    //                     }


    //                     setUploadResults(prev => [
    //                       ...prev,
    //                       {
    //                         file,
    //                         index,
    //                         downloadURL,
    //                         coverURL: coverURL || "",
    //                         fileHash
    //                       }
    //                     ]);

    //                     // saveMetadataToMongoDB(file, index, downloadURL, coverURL, fileHash);
    //                     setUploading(false);
    //                   } catch (descErr) {
    //                     console.error("❌ AI description fetch failed:", descErr);
    //                     setUploading(false);
    //                     alert("Failed to generate document description.");
    //                   }
    //                   // saveMetadataToMongoDB(file, index, downloadURL, coverURL, fileHash); // Save metadata once file is uploaded
    //                   // setUploading(false);
    //                 } catch (error) {
    //                   console.error(`Error fetching cover art URL for ${file.name}:`, error);
    //                 }
    //               },)
    //             } else {
    //               try {
    //                 // 🔥 Get AI-generated description
    //                 const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, {
    //                   fileUrl: downloadURL
    //                 });

    //                 const aiDescription = aiRes.data.description;
    //                 const parsedText = aiRes.data.parsedText || "";

    //                 if (aiDescription && aiDescription.trim() !== "") {
    //                   setUserOriginalDesc(fileDetails[currentIndex].description || ""); // store user version
    //                   setAiOverrodeDesc(true);
    //                   setDescription(aiDescription);

    //                   const updated = [...fileDetails];
    //                   updated[currentIndex].description = aiDescription;
    //                   updated[currentIndex].parsedText = parsedText; 
    //                   setFileDetails(updated);
    //                 }

    //                 setUploadResults(prev => [
    //                   ...prev,
    //                   {
    //                     file,
    //                     index,
    //                     downloadURL,
    //                     coverURL: "",
    //                     fileHash
    //                   }
    //                 ]);

    //                 // 🧾 Proceed to save metadata
    //                 // saveMetadataToMongoDB(file, index, downloadURL, "", fileHash);
    //                 setUploading(false);
    //               } catch (descErr) {
    //                 console.error("❌ AI description fetch failed:", descErr);
    //                 alert("Failed to generate document description.");
    //               }
    //               // saveMetadataToMongoDB(file, index, downloadURL, "", fileHash); // Save metadata once file is uploaded
    //               // setUploading(false);
    //             }
    //           } catch (error) {
    //             console.error(`Error fetching download URL for ${file.name}:`, error);
    //           }
    //         },
            
    //       );
    //     } else {
    //       alert(`Duplicate file detected for ${file.name}, skipping upload.`);
    //       console.log(`Duplicate file detected for ${file.name}, skipping upload.`);
    //     }
    //   });
      
    //   });

    selectedFiles.forEach((file, index) => {
      const { fileHash } = fileDetails[index];

      const checkDuplicate = async () => {
        const response = await fetch(`${TRIGGER}/api/check-duplicate?fileHash=${fileHash}`);
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error fetching duplicate check:', errorText);
          throw new Error('Failed to check for duplicates');
        }

        return await response.json(); // Now returns { duplicate: true/false, documentId?, fileUrl?, title? }
      };

      checkDuplicate().then(async (result) => {
        if (result.duplicate) {
          const view = window.confirm(`⚠️ ${file.name} already exists.\n\nDo you want to view the existing document?`);
          if (view && result.documentId) {
            window.open(`/document/${result.documentId}`, '_blank');
          }
          console.log(`🛑 Skipping upload for duplicate file: ${file.name}`);
          return; // Stop processing this file
        }

        // ✅ Proceed if no duplicate
        const isPdf = file.type === 'application/pdf';
        if (!isPdf) {
          setUseAiDesc(false);
          setMime(false);
          alert("Only PDF files are supported for description.");
          return;
        }

        const storageRef = ref(storage, `library-document-uploads/${file.name}-${Date.now()}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on(
          "state_changed",
          (snapshot) => {
            setUploading(true);
            setShowModal(false);
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadProgress((prevProgress) => {
              const updated = [...prevProgress];
              updated[index] = { fileName: file.name, progress: Math.round(progress) };
              return updated;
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

              // ✅ Optional Cover Art Upload
              const handleCoverUpload = async () => {
                if (!fileDetails[index].coverArt) return "";

                const coverRef = ref(storage, `document-cover-art/${file.name}-${Date.now()}`);
                const coverTask = uploadBytesResumable(coverRef, fileDetails[index].coverArt);

                return new Promise((resolve, reject) => {
                  coverTask.on("state_changed", null,
                    (error) => reject(error),
                    async () => {
                      const url = await getDownloadURL(coverTask.snapshot.ref);
                      resolve(url);
                    }
                  );
                });
              };

              const coverURL = await handleCoverUpload();

              // ✅ Get AI Description
              try {
                const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, {
                  fileUrl: downloadURL
                });

                const aiDescription = aiRes.data.description;
                const parsedText = aiRes.data.parsedText || "";

                if (aiDescription && aiDescription.trim() !== "") {
                  setUserOriginalDesc(fileDetails[index].description || "");
                  setAiOverrodeDesc(true);
                  setDescription(aiDescription);

                  const updated = [...fileDetails];
                  updated[index].description = aiDescription;
                  updated[index].parsedText = parsedText;
                  setFileDetails(updated);
                }

                setUploadResults((prev) => [
                  ...prev,
                  {
                    file,
                    index,
                    downloadURL,
                    coverURL,
                    fileHash
                  }
                ]);

              } catch (descErr) {
                console.error("❌ AI description fetch failed:", descErr);
                alert("AI failed to generate description.");
              }
            } catch (error) {
              console.error(`Error fetching download URL for ${file.name}:`, error);
            }
            setUploading(false);
          }
        );
      });
    });
  };
  
  

  const handleDismiss = (fileName) => {
    // Logic to remove the file from completedFiles
    setCompletedFiles((prev) => [...prev, fileName]);
  
    // Optionally, check if there are any more progress bars left
    if (uploadProgress.filter(({ fileName }) => !completedFiles.includes(fileName)).length === 0) {
      // Logic to hide the modal (if you're using state to control visibility)
      setShowModal(false); 
    }
  };
  

  const handleFileInputClick = (type) => {
    setFileType(type);
    fileInputRef.current.accept = type === 'video' ? 'video/*' : '.pdf,.doc,.docx,.ppt,.pptx';
    fileInputRef.current.click();
    setIsModalOpen1(false);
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

    const metadata = {
      publisherId: userId,
      publisher: userName,
      institution: selectedUniversity,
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
        const schoolTopic = `${selectedSchool.toLowerCase()}`;
        await sendNotificationToTopic(
          [selectedDepartment, schoolTopic],
          `📚 New ${schoolTopic} Book!`,
          `${metadata.publisher} uploaded "${metadata.title}" inside the "${selectedDepartment}" department.`,
          `https://greenbooks.co.ke/document/${response.data._id}`
        );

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
 
  const scrollToTop = () => {
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const createPost = () => {
    localStorage.removeItem("blogId");
    window.open(`/blogEditor`, '_blank');
  };

  const handleAiCheckboxChange = (e) => {
    if (mime) {
      const checked = e.target.checked;
      setUseAiDesc(checked);

      const updated = [...fileDetails];
      updated[currentIndex].useAiDesc = checked; // ✅ mark it

      updated[currentIndex].description = checked
        ? "To be described by GB AI..."
        : "";

      setDescription(updated[currentIndex].description);
      setFileDetails(updated);
    } else {
      alert("Only PDF files are supported for AI description.");
      e.target.checked = false;
      setUseAiDesc(false);
    }
  };

  const sendNotificationToTopic = async (topics, title, body, url = "") => {
    try {
      const response = await axios.post(
        `${TRIGGER}/notify/book`,
        { topics: Array.isArray(topics) ? topics : [topics], title, body, url },
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.status === 200) {
        const topicsList = Array.isArray(topics) ? topics.join(", ") : topics;
        console.log(`Notification sent to topic(s): ${topicsList}`);
      } else {
        console.error("Failed to send notification", response.data);
      }
    } catch (error) {
      console.error("Error sending notification to topic(s):", error);
    }
  };


    return (
        <div className="publisher-container">
      <div className="publisher-overlay">
          <h1 className="publisher-title">Become a Publisher on Green Books</h1>
          <p className="publisher-text">
              Help digitize the university curriculum by publishing lecture notes, course materials, 
              and research papers. Your contributions will not only support the learning of future students and researchers but also help in the global effort of forest conservation.
          </p>
          <button className="publish-button" 
          onClick={isSignedIn ? () => {setIsModalOpen1(true)} : openModal}
          >Select your documents</button>
          
          {
            fileType === 'video' ? (
              <input
           id="file-input"
           type="file"
           ref={fileInputRef}
           style={{ display: 'none' }}
           accept={'video/*'}
           onChange={handleVideoChange}
         />
            ) : (
              <input
              id="file-input"
              type="file"
              multiple
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept={'.pdf,.doc,.docx,.ppt,.pptx'}
              onChange={handleFileChange}
            />
            )
          }
        
       
         
      </div>  
      <div className='progress-modal'>
        <div className='progress-content'>
        {uploadProgress.filter(({ fileName }) => !completedFiles.includes(fileName)).length > 0 ? (
          uploadProgress
            .filter(({ fileName }) => !completedFiles.includes(fileName)) // Show only files not dismissed
            .map(({ fileName, progress }, index) => (
              <ProgressBar
                key={fileName}
                fileName={fileName}
                progress={progress}
                description={fileDetails[index]?.description} // show generated desc
                finalizing={finalizing}
                final={uploading}
                onFinalize={handleFinalizeUpload} 
                onDismiss={() => handleDismiss(fileName)}
              />
            ))
        ) : (
          <p>No ongoing uploads</p> // Optional: message when there are no uploads
        )}
        </div>
      
      </div>       
      <div className="publisher-features">
          <div className="feature-box">
              <FontAwesomeIcon icon={faBook} className='feature-icon' />
              <p>Digitize Your Curriculum</p>
          </div>
          <div className="feature-box">
              <FontAwesomeIcon icon={faLeaf} className='feature-icon' />
              <p>Earn Carbon Footprints</p>
          </div>
          <div className="feature-box">
              <FontAwesomeIcon icon={faFileAlt} className='feature-icon' />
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
            
          <button className="contribute-button" 
          onClick={isSignedIn ? createPost : openModal}> + Create New Post</button>
      </div>
      <video className="publisher-background-video" autoPlay loop muted>
          <source src="your-background-video.mp4" type="video/mp4" />
      </video>
    

      {isModalOpen && (
        <SignIn closeModal={closeModal}/>
      )}
s
      <div className="document-upload-modal"> 
        {showModal && (
          <div className="modal">
            <div className="modal-content">
              <button className="close-button" onClick={handleCloseModal}>
                &times;
              </button>

              <div ref={topRef}></div>


              <form onSubmit={handleUpload}>
                <div style={{ marginBottom: '25px', width: '100%', alignItems: 'center' }}>
                  <h3 style={{ color: 'white', backgroundColor: 'black', padding: '10px' }}>
                    {selectedFiles[currentIndex].name}
                  </h3>
                  
                  <p style={{color: 'aquamarine'}}>Uploads are done one institution and school at a time.</p>
                  <h4 style={{ color: 'aquamarine' }}>
                    {`Describe this document: "${selectedFiles[currentIndex].name}"`}
                  </h4>

                  {/* University Selector */}
                  <label style={{display: 'block', marginBottom: '8px', marginTop: '20px', fontWeight: 'bold'}}>Select Your University:</label>
                  <select
                    value={selectedUniversity}
                    onChange={(e) => setSelectedUniversity(e.target.value)}
                    required
                  >
                    <option value="">-select option-</option>

                    <optgroup label="🏛️ Public Universities">
                      <option value="University of Nairobi (UoN)">University of Nairobi (UoN) – Nairobi</option>
                      <option value="Kenyatta University (KU)">Kenyatta University (KU) – Nairobi</option>
                      <option value="Moi University">Moi University – Eldoret</option>
                      <option value="Jomo Kenyatta University of Agriculture and Technology (JKUAT)">JKUAT – Juja</option>
                      <option value="Egerton University">Egerton University – Njoro, Nakuru</option>
                      <option value="Maseno University">Maseno University – Maseno</option>
                      <option value="Masinde Muliro University (MMUST)">MMUST – Kakamega</option>
                      <option value="Technical University of Kenya (TUK)">TUK – Nairobi</option>
                      <option value="Multimedia University of Kenya">Multimedia University – Nairobi</option>
                      <option value="Dedan Kimathi University (DeKUT)">DeKUT – Nyeri</option>
                      <option value="Meru University of Science and Technology">Meru University – Meru</option>
                      <option value="Pwani University">Pwani University – Kilifi</option>
                      <option value="South Eastern Kenya University (SEKU)">SEKU – Kitui</option>
                      <option value="Laikipia University">Laikipia University – Nyahururu</option>
                      <option value="Chuka University">Chuka University – Chuka</option>
                      <option value="Kisii University">Kisii University – Kisii</option>
                      <option value="Rongo University">Rongo University – Migori County</option>
                      <option value="University of Eldoret">University of Eldoret – Eldoret</option>
                      <option value="Taita Taveta University">Taita Taveta University – Voi</option>
                      <option value="Karatina University">Karatina University – Karatina</option>
                    </optgroup>

                    <optgroup label="🏛️ Private Universities">
                      <option value="Strathmore University">Strathmore University – Nairobi</option>
                      <option value="USIU-Africa">USIU-Africa – Nairobi</option>
                      <option value="Daystar University">Daystar University – Nairobi/Athi River</option>
                      <option value="Mount Kenya University (MKU)">MKU – Thika</option>
                      <option value="Catholic University of Eastern Africa (CUEA)">CUEA – Nairobi</option>
                      <option value="Kenya Methodist University (KeMU)">KeMU – Meru/Nairobi</option>
                      <option value="Africa Nazarene University (ANU)">ANU – Ongata Rongai</option>
                      <option value="Scott Christian University">Scott Christian University – Machakos</option>
                      <option value="Adventist University of Africa">Adventist University – Nairobi</option>
                      <option value="Kabarak University">Kabarak University – Nakuru</option>
                    </optgroup>

                    <optgroup label="🏫 Technical Universities and Polytechnics">
                      <option value="Technical University of Mombasa (TUM)">TUM – Mombasa</option>
                      <option value="Kenya Technical Trainers College (KTTC)">KTTC – Nairobi</option>
                      <option value="Kisumu National Polytechnic">Kisumu National Polytechnic – Kisumu</option>
                      <option value="Eldoret National Polytechnic">Eldoret National Polytechnic – Eldoret</option>
                      <option value="Kenya Coast National Polytechnic">Kenya Coast National Polytechnic – Mombasa</option>
                      <option value="Meru National Polytechnic">Meru National Polytechnic – Meru</option>
                      <option value="Kabete National Polytechnic">Kabete National Polytechnic – Nairobi</option>
                      <option value="Nyeri National Polytechnic">Nyeri National Polytechnic – Nyeri</option>
                      <option value="Rift Valley Technical Training Institute (RVTTI)">RVTTI – Eldoret</option>
                      <option value="Thika Technical Training Institute">Thika TTI – Thika</option>
                      <option value="Kiambu Institute of Science and Technology (KIST)">KIST – Kiambu</option>
                    </optgroup>

                    <optgroup label="🏫 Teacher Training Colleges (TTCs)">
                      <option value="Kenyatta University School of Education">Kenyatta University – School of Education</option>
                      <option value="Kagumo Teachers College">Kagumo Teachers College – Nyeri</option>
                      <option value="Machakos Teachers College">Machakos Teachers College – Machakos</option>
                      <option value="Asumbi Teachers College">Asumbi Teachers College – Homa Bay</option>
                      <option value="Shanzu Teachers College">Shanzu Teachers College – Mombasa</option>
                      <option value="Egoji Teachers College">Egoji Teachers College – Meru</option>
                      <option value="Baringo Teachers Training College">Baringo TTC – Baringo</option>
                    </optgroup>

                    <optgroup label="🏫 Medical Training Colleges">
                      <option value="Kenya Medical Training College (KMTC)">KMTC – 70+ campuses</option>
                      <option value="Outspan Medical College">Outspan Medical College – Nyeri</option>
                      <option value="Karen Hospital Medical Training College">Karen Hospital MTC – Nairobi</option>
                      <option value="PCEA Chogoria School of Nursing">PCEA Chogoria Nursing – Tharaka Nithi</option>
                      <option value="Aga Khan University School of Nursing and Midwifery">Aga Khan Nursing – Nairobi</option>
                    </optgroup>

                    <optgroup label="🏫 Hospitality, ICT, and Specialized Institutions">
                      <option value="Kenya Utalii College">Kenya Utalii College – Nairobi</option>
                      <option value="Institute of Advanced Technology (IAT)">IAT – Nairobi & branches</option>
                      <option value="Zetech University">Zetech University – Nairobi</option>
                      <option value="Riara University">Riara University – Nairobi</option>
                      <option value="Gretsa University">Gretsa University – Thika</option>
                      <option value="East African School of Aviation">East African School of Aviation – Nairobi</option>
                      <option value="Kenya Institute of Mass Communication (KIMC)">KIMC – Nairobi</option>
                      <option value="Kenya School of Law">Kenya School of Law – Karen</option>
                      <option value="Kenya Institute of Management (KIM)">KIM – Nationwide</option>
                      <option value="Tangaza University College">Tangaza University College – Nairobi</option>
                    </optgroup>
                  </select>

                  {/* School Selection */}
                  <h2 style={{ color: 'white', marginTop: '20px' }}>Select School:</h2>
                  <div className="form-group">
                    <select id="school-select" value={selectedSchool} onChange={handleSchoolChange}>
                      <option value="">-select a school-</option>
                      {Object.keys(schoolToIndexMap).map((school, index) => (
                        <option key={index} value={school}>{school}</option>
                      ))}
                    </select>

                    {/* Department Selection */}
                    {selectedSchool && (
                      <div>
                        <h3 style={{ color: 'white', marginTop: '30px', marginBottom: '7px' }}>
                          Select Department:
                        </h3>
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

                        <h4 style={{ marginBottom: '5px', color: 'white', marginTop: '10px' }}>
                          Document Type
                        </h4>
                        <div className="document-type-section">
                          <div style={{ display: 'flex', flexDirection: 'row', width: '80%', marginLeft: '35px' }}>
                            <div style={{ flex: '1' }}>
                              <input 
                                type="checkbox" 
                                id="test-paper" 
                                checked={fileDetails[currentIndex]?.isTestPaper || false}
                                onChange={handleTestPaperChange}
                              />
                              <label htmlFor="test-paper">Past Test Paper</label>
                            </div>
                            <div style={{ flex: '1' }}>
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
                    <div>
                      <img 
                        src={URL.createObjectURL(fileDetails[currentIndex].coverArt)} 
                        alt="Preview" 
                        style={{ width: '100px', height: '100px', marginTop: '10px' }} 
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
                  <button className="cancel-btn" onClick={handleCloseModal}>❌ Cancel</button>

                  {selectedFiles.length > 1 && (
                    <button 
                      type="button" 
                      className="prev-btn"
                      onClick={handlePrev}
                      disabled={currentIndex === 0}
                    >
                      ⬅️ Prev
                    </button>
                  )}

                  <p>{`${currentIndex + 1} of ${selectedFiles.length}`}</p>

                  {selectedFiles.length > 1 && (
                    <button 
                      type="button" 
                      className="next-btn"
                      onClick={handleNext}
                      disabled={currentIndex === selectedFiles.length - 1}
                    >
                      Next ➡️
                    </button>
                  )}

                  <button type="submit" className="upload-btn">⬆️ Upload</button>

                </div>

                <div className='modal-actions'>
                   {uploadResults.length > 0 && (
                    <button
                      type="button"
                      onClick={handleFinalizeUpload(selectedFiles[currentIndex].name)}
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
        )}
      </div>


      {showVideoModal && (
        <VideoUploadModal
          showModal={showVideoModal}
          handleCloseModal={closeVideoModal}
          videoFile={selectedVideoFile}
          setUploadProgress={setUploadProgress}
        />
      )}

      <Modal className='modal-overlay' open={isModalOpen1} onClose={() => setIsModalOpen1(false)}>
                <Box className="modal-box">
                    <h2 className="modal-title">Select upload type</h2>
                    
                    <Button 
                        variant="contained" 
                        color="primary" 
                        style={{marginRight: '20px'}}
                        onClick={() => handleFileInputClick('document')} 
                    >
                        Documents
                    </Button>
                    <Button 
                        variant="contained" 
                        color="primary" 
                        onClick={() => handleFileInputClick('video')} 
                    >
                        Audio-visuals
                    </Button>
                </Box>
      </Modal>
        </div>
    );
};

export default Publisher;
