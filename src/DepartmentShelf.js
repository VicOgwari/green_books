import React from 'react';
import { useParams } from 'react-router-dom';
import DocumentCard from './DocumentCard'
import './DepartmentShelf.css';
import { useState, useEffect, useRef } from 'react';
import VideoCard from './VideoCard';
import DocumentUploadModal from './DocumentUploadModal';
import SignIn from './Auth/SignIn';
import { Modal, Box, TextField, Button } from '@mui/material';
import VideoUploadModal from './VideoUploadModal';

// Mapping school names to department list indices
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


const DepartmentShelf = () => {
  const { school } = useParams(); // Get school name from route
  const fileInputRef = useRef(null);
  const [documentsByDepartment, setDocumentsByDepartment] = useState({});
  const [files, setFiles] = useState(null);
  const [fileType, setFileType] = useState(''); 
  const [department, setDepartment] = useState(null);
  const [uploadProgress, setUploadProgress] = useState([]); // Array to store progress for each file
  const [fileDetails, setFileDetails] = useState([]);
  const [isModalOpen1, setIsModalOpen1] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isSignedIn, setSignedIn] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);


  const [loading, setLoading] = useState(true);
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

  const TRIGGER = process.env.REACT_APP_TRIGGER;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const groupedDocuments = await fetchBooksBySchool(school);
      setDocumentsByDepartment(groupedDocuments);
      setLoading(false);
    };

    const token = localStorage.getItem('token');
    if (token) {
      setSignedIn(true)
    }

    fetchData();
  }, [school]);

  // API call to fetch books by school
  const fetchBooksBySchool = async (school) => {
    try {
      const response = await fetch(`${TRIGGER}/api/documents?school=${school}`);
      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }
      const documents = await response.json();
      
      // Group documents by department
      const documentsByDepartment = documents.reduce((acc, doc) => {
        const department = doc.department || "Others";
        if (!acc[department]) {
          acc[department] = [];
        }
        acc[department].push(doc);
        return acc;
      }, {});
  
      return documentsByDepartment;
    } catch (error) {
      console.error("Error fetching documents:", error);
      return {};
    }
  };
    

  const books = [
    {
      title: "Agricultural Economics",
      image: "https://via.placeholder.com/100x100.png?text=Agricultural+Economics",
      authorName: "John Doe",
      publisher: "user123",
      backgroundColor: "#f0e68c", // Example color
      type: "book"
    },
    {
      title: "Farm Management",
      image: "https://via.placeholder.com/100x100.png?text=Farm+Management",
      authorName: "Jane Smith",
      publisher: "user456",
      backgroundColor: "#add8e6", // Example color
      type: "book"
    },
    // Add more books...
  ];

  const videos = [
    { title: "Intro to Agribusiness", thumbnail: "https://via.placeholder.com/100x100.png?text=Agribusiness+Video", authorName: "Dr. Green", type: "video" },
    { title: "Civil Engineering Basics", thumbnail: "https://via.placeholder.com/100x100.png?text=Civil+Eng+Video", authorName: "Eng. Brown", type: "video"}
  ]

  const combinedList = [...books, ...videos];

// Step 2: Shuffle the combined list (Fisher-Yates algorithm)
const shuffleArray = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]]; // Swap elements
  }
  return array;
};

const shuffledList = shuffleArray(combinedList);
const renderItems = (items) => {
  return items.map((item, index) => (
    <DocumentCard
      key={index}
      document={item}
      backgroundColor={item.backgroundColor || "#fff"}
    />
  ));
};

  // Get the department list based on the school name
  const departmentList = departments[schoolToIndexMap[school]] || [];
  const handleDocSelect = (departmentName) => {
    setDepartment(departmentName);
  }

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
          fileHash: hash // Store file hash
        };
      }));
  
      setFiles(files);
      setUploadProgress([]); // Reset progress on new selection
      setFileDetails(updatedFileDetails); // Set file details with hashes included
      setShowModal(true);
    } else {
      alert('Try again.');
    }
  };

  const handleFileInputClick = (type) => {
    setFileType(type);
    fileInputRef.current.accept = type === 'video' ? 'video/*' : '.pdf,.doc,.docx,.ppt,.pptx';
    fileInputRef.current.click();
    setIsModalOpen1(false);
  };

  const openModal = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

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

  return (
    <div className="department-shelf">
      <h2>{school} Departments</h2>

      {loading ? (
        <p>Loading departments...</p>
      ) : (
        departmentList.length > 0 ? (
          departmentList.map((departmentName, index) => (
            <div key={index} className="department-section">
              <h3>{departmentName}</h3>
              <Button onClick={isSignedIn ? () => {setIsModalOpen1(true)} : openModal}
              >Add documents</Button>
              <div className="documents-container">
                {documentsByDepartment[departmentName] && documentsByDepartment[departmentName].length > 0 ? (
                  renderItems(documentsByDepartment[departmentName])
                ) : (
                  <p>No documents available</p>
                )}
              </div>
            </div>
          ))
        ) : (<p>No departments available for {school}.</p>)     
      )
      }

      {isModalOpen && (
        <SignIn closeModal={closeModal}/>
      )}

      {
        files && <DocumentUploadModal
        selectedFiles={files}
        school={school}
        departments={departments}
        schoolToIndexMap={schoolToIndexMap}
        modalShow={showModal}
        details={fileDetails}
      />
      
      }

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



export default DepartmentShelf;
