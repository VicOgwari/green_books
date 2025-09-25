import React, { useState } from 'react';
import Modal from 'react-modal';
import './AIStudyModal.css';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './friebaseConfig';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist/webpack';
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;


const AIStudyModal = ({
  userId,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [file, setFile] = useState(null);
  const [department, setDepartment] = useState('');
  const [selectedLevels, setSelectedLevels] = useState([]);
  const [isTestPaper, setIsTestPaper] = useState(false);
  const [isCourseContent, setIsCourseContent] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [selectedSchool, setSelectedSchool] = useState();
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState([]);
  const [description, setDescription] = useState('To be described by AI.GB...');
  const [useAiDesc, setUseAiDesc] = useState(true);
  const [aiOverrodeDesc, setAiOverrodeDesc] = useState(false);
  const [loadingDesc, setLoadingDesc] = useState(false);
  const [userOriginalDesc, setUserOriginalDesc] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#1bb104ff');
  const [readyToStudy, setReadyToStudy] = useState(false);
  const [parsedText, setParsedText] = useState('');
  const [mime, setMime] = useState(true);
  const [parsedPages, setParsedPages] = useState([]);
  const [uploadedDocId, setUploadedDocId] = useState(null);
  const [chunks, setChunks] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setSelectedSchool('');
      setDepartment('');
      setSelectedLevels([]);
      setIsTestPaper(false);
      setUploading(false);
      setReadyToStudy(false);
      setParsedText('');
      setIsCourseContent(false);
      setIsTestPaper(false);
      setDescription('To be described by AI.GB...');
      setUseAiDesc(true);
    }
  }, [isOpen]);

  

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

  const handleDescriptionChange = (e) => {
    const newDesc = e.target.value;
    setDescription(newDesc);

    // Once user types, remove the AI override state
    if (aiOverrodeDesc) {
      setAiOverrodeDesc(false);
    }
  };

  const handleUndoAI = () => {
    setAiOverrodeDesc(false);
    setDescription(userOriginalDesc);
  };

  const handleFileChange = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile && uploadedFile.type === 'application/pdf') {
      setFile(uploadedFile);
      setMime(true);
    } else {
      setUseAiDesc(false);
      setMime(false);
      alert('Only PDF files are supported.');
    }
  };

  const handleAiCheckboxChange = (e) => {
    const checked = e.target.checked;
    setUseAiDesc(checked);

    const description = checked ? "To be described by AI.GB..." : "";
    setDescription(description);
    // if (mime) {
    // }else {
    //   alert("Only PDF files are supported for AI description.");
    //   e.target.checked = false; // Uncheck the box if not a PDF
    //   setUseAiDesc(false);
    // }
  };

  const handleLevelChange = (e) => {
    const value = e.target.value;
    setSelectedLevels((prev) =>
      prev.includes(value)
        ? prev.filter((lvl) => lvl !== value)
        : [...prev, value]
    );
  };

  const handleDocTypeChange = (type) => {
    setIsTestPaper(type === 'test');
    setIsCourseContent(type === 'course');
  };

  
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
  const departmentList = departments[schoolToIndexMap[selectedSchool]] || [];
  const levels = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Masters', 'PhD'];

  const computeFileHash = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  };

  const generateSlug = (title) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  
  const handleSubmit = async () => {
    if (
      !file ||
      !department ||
      selectedLevels.length === 0 ||
      !selectedUniversity || description.trim() === "" ||
      !selectedSchool ||
      (!isTestPaper && !isCourseContent)
    ) {
      alert('Please fill in all required fields.');
      return;
    }

    setUploading(true);

    if (file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || file.type === "application/vnd.ms-excel" || file.name.endsWith('.ppt')) {
        setUseAiDesc(false);
        setMime(false);
        setDescription("");
        alert("Only PDF files are supported for AI description.");
        alert("You will have to describe it on your own.");
        return;
      }

    try {
      // ✅ Check for duplicates
      const fileHash = await computeFileHash(file);
      const duplicateCheck = await fetch(`${TRIGGER}/api/check-duplicate?fileHash=${fileHash}`);
      const result = await duplicateCheck.json();

      if (result.duplicate) {
        const userWantsToView = window.confirm(
          "⚠️ This document already exists.\n\nWould you like to view it?"
        );
        if (userWantsToView && result.documentId) {
          window.open(`/document/${result.documentId}`, "_blank");
        }
        setUploading(false);
        return;
      }

      // ✅ Prepare metadata
      const metadata = {
        publisherId: userId,
        publisher: localStorage.getItem("userName"),
        institution: selectedUniversity,
        title: file.name,
        fileHash,
        description: description || "No description available.",
        parsedPages: "",
        levels: selectedLevels,
        backgroundColor: "",
        isTestPaper,
        isCourseContent,
        school: selectedSchool,
        department,
        fileUrl: "",
        coverArt: "",
        type: "book",
        chunks: chunks || [],
        token: localStorage.getItem("token"),
      };

      // ✅ Upload to Firebase
      const metadataFB = { contentType: file.type };
      const storageRef = ref(storage, `library-document-uploads/${file.name}-${Date.now()}`);
      const uploadTask = uploadBytesResumable(storageRef, file, metadataFB);

      uploadTask.on(
        "state_changed",
        null,
        (error) => {
          console.error("Upload error:", error);
          alert(`Failed to upload ${file.name}`);
          setUploading(false);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          metadata.fileUrl = downloadURL;

          try {
            // ✅ Generate AI description & parsed pages
            setLoadingDesc(true);
            console.log("File type:", file.type);
              if (file.type === "application/pdf" || 
                  file.type === "application/vnd.ms-powerpoint" || 
                  file.type === "application/x-mspowerpoint" || 
                  file.type === "application/msword" || 
                  file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || 
                  file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation") {
                    console.log("Requesting AI description for:", file.name);
                try {
                  const aiRes = await axios.post(`${TRIGGER}/api/describe-doc`, { 
                    fileUrl: downloadURL, 
                    fileType: file.type 
                  });
                  const aiDescription = aiRes.data.description;
                 if (aiDescription && aiDescription.trim() !== "") {
                    setDescription(aiDescription);
                    metadata.description = aiDescription;
                    metadata.chunks = aiRes.data.chunks || [];
                    metadata.parsedPages = aiRes.data.parsedPages || "";
                    metadata.backgroundColor = backgroundColor;
                    setParsedPages(aiRes.data.parsedPages || []);
                    setChunks(aiRes.data.chunks || []);
                  }
                  

                   if (aiDescription?.trim()) {
                    setUserOriginalDesc(description || "");
                    setAiOverrodeDesc(true);
                    setDescription(aiDescription);
                    metadata.description = aiDescription;
                  }

                } catch (descErr) {
                  console.error("❌ AI description failed:", descErr);
                  alert("AI failed to describe the document.");
                  alert("Re-upload document.");
                  setUploading(false);
                  return;
                }
              }

            

            // ✅ Save to MongoDB
            const saveRes = await axios.post(`${TRIGGER}/api/documents`, metadata, {
              headers: { "Content-Type": "application/json" },
            });

            // ⬅️ Store in state for "Begin Studying"
            setParsedPages(parsedPages);
            setUploadedDocId(saveRes.data._id);
            setReadyToStudy(true);

            setUploadResults((prev) => [
              ...prev,
              { file, downloadURL, coverURL: "", fileHash },
            ]);

            setLoadingDesc(false);

            // ✅ 🔔 Notify subscribers (department + school)
            const slug = generateSlug(metadata.title);

            await fetch(`${TRIGGER}/notify/book`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                topics: [department, selectedSchool], // notify both dept + school
                title: `📚 New Document in ${department}`,
                body: `${metadata.publisher} uploaded "${metadata.title}"`,
                url: `https://greenbooks.co.ke/document/${slug}-${saveRes.data._id}`, // link to doc
              }),
            });

          } catch (descErr) {
            console.error("❌ AI description or upload failed:", descErr);
            alert("Failed to generate description or upload.");
            alert("You can still study the document, but you'll need to provide your own description.");
            setUploading(false);
            setLoadingDesc(false);
            return;
          }
        }
      );
    } catch (error) {
      console.error("Final error:", error);
      alert("Something went wrong. Please try again.");
      setUploading(false);
      setLoadingDesc(false);
    }
  };





   const handleSchoolChange = (e) => {
    const school = e.target.value
    setSelectedSchool(school)
    setDepartment('') // Reset department when school changes
  }

  const handleBackgroundColorChange = () => {
    const newColor = getRandomColor();
    setBackgroundColor(newColor);
  };

  function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} className="ai-modal" overlayClassName="ai-overlay">
      <button className="close-btn" onClick={onClose}>✖</button>
      <h2 style={{ textAlign: "center", color: "#ffff" }}>📘 Study With AI.GB</h2>

      {/* PDF Upload */}
      <label htmlFor="pdf-upload" className="modal-label">Select a PDF document:</label>
      <input type="file" accept="application/pdf" onChange={handleFileChange} />

      <div className="school-dept-container">
        {/* School Select */}
        <div>
          <label className="modal-label">School:</label>
          <select id="school-select" value={selectedSchool} onChange={handleSchoolChange}>
            <option value="">-select a school-</option>
            {Object.keys(schoolToIndexMap).map((school, index) => (
              <option key={index} value={school}>{school}</option>
            ))}
          </select>
        </div>

        {/* Department Select */}
        {selectedSchool && (
          <div>
            <label className="modal-label">Select Department:</label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">-select a department-</option>
              {departmentList.map((dep, idx) => (
                <option key={idx} value={dep}>{dep}</option>
              ))}
            </select>
          </div>
        )}
      </div>


      {/* Document Levels */}
      <div className="document-level-section">
        <h4>Select Document Level</h4>
        <div className="document-level-grid">
          {levels.map((level, index) => (
            <div key={index}>
              <input
                type="checkbox"
                id={level}
                value={level}
                checked={selectedLevels.includes(level)}
                onChange={handleLevelChange}
              />
              <label htmlFor={level}>{level}</label>
            </div>
          ))}
        </div>
      </div>

      {/* Document Type */}
      <div className="document-type-section">
        <label className="modal-label">Document Type:</label>
        <div className="doc-type-options">
          <label>
            <input
              type="checkbox"
              checked={isTestPaper}
              onChange={() => handleDocTypeChange('test')}
            />
            Past Test Paper
          </label>
          <label>
            <input
              type="checkbox"
              checked={isCourseContent}
              onChange={() => handleDocTypeChange('course')}
            />
            Course Content
          </label>
        </div>
      </div>


      {/* University Selector */}
      <label className="modal-label">Select Your University or College:</label>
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


      <div>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
          <input
            type="checkbox"
            checked={useAiDesc}
            onChange={handleAiCheckboxChange}
          />
          Let AIGB describe this document
        </label>
        <textarea
          placeholder="Enter document description (Try)"
          value={description || ''}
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
              ✅ Generated by AI.GB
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

     <button 
        type="button" 
        onClick={handleBackgroundColorChange} 
        style={{ 
          backgroundColor: backgroundColor,
          color: '#fff', padding: '10px', border: 'none', cursor: 'pointer', marginTop: '10px', borderRadius: '5px'}}
      >
        Change Document Color
      </button>

      {readyToStudy ? (
        <button
          className="submit-btn-1"
          onClick={() => {
            const studyPayload = {
              parsedPages, 
              studySettings: {
                school: selectedSchool,
                department,
                levels: selectedLevels,
                type: isTestPaper ? 'test' : 'course',
                duration: "",
                query: "",
              }
            };

            // Store payload for the new tab
            sessionStorage.setItem("aiStudyPayload", JSON.stringify(studyPayload));

            // Open the new tab directly into study mode
            window.open(`/document/${uploadedDocId}?aiStudy=true`, "_blank");

            onClose();
          }}
        >
          🚀 Begin Studying
        </button>
      ) : (
        <button className="submit-btn" onClick={handleSubmit} disabled={uploading}>
          {uploading ? '⏳ Preparing...' : '📤 Prepare Document'}
        </button>
      )}


      </div>

      {/* Custom Query */}
      {/* <label className="modal-label">What would you like help with specifically?</label>
      <textarea
        rows="3"
        value={customQuery}
        onChange={(e) => setCustomQuery(e.target.value)}
        placeholder="e.g. Summarize this for exams, give me flashcards, etc."
      /> */}

              
    </Modal>
  );
};

export default AIStudyModal;
