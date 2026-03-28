import { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { Tabs, Tab } from "@mui/material";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import CommentsSection from "./CommentsSection";
import ContributorsSection from "./ContributorsSection";
import AIStudyViewerModal from "../AIStudyViewerModal";
import SignIn from "../Auth/SignIn";
import "./DocumentViewer.css";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';


pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;



const DocumentViewer = () => {
  const location = useLocation();
  const { slugAndId } = useParams();
  const id = slugAndId.split('-').pop(); 
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const [fileUrl, setFileUrl] = useState("");
  const [isPdf, setIsPdf] = useState(false);
  const [isVideo, setIsVideo] = useState(false);
  const [isOffice, setIsOffice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loading1, setLoading1] = useState(false);
  const [docResponse, setDocResponse] = useState(null);
  const [publisherResponse, setPublisherResponse] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [isSidePanelVisible, setIsSidePanelVisible] = useState(false);
  const [numPages, setNumPages] = useState(null);
  const [isSignedIn, setIsSignedIn] = useState(false);
  // AI study states
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);
  const [studyChunks, setStudyChunks] = useState([]);
  const [studySettings, setStudySettings] = useState({
    school: "",
    department: "",
    levels: [],
    type: "",
    duration: "",
    query: "",
  });

  let fileUrl1 = "";

  useEffect(() => {
    if (!id) return;

    const fetchDocumentData = async () => {
      try {
        setLoading(true);

        // ✅ Track unique views
        const viewed = sessionStorage.getItem(`viewed-${id}`);
        if (!viewed) {
          await fetch(`${TRIGGER}/api/documents/${id}/view`, { method: "PATCH" });
          sessionStorage.setItem(`viewed-${id}`, "true");
        }

        // ✅ Fetch clean JSON document
        const response = await axios.get(`${TRIGGER}/api/documents/${id}`);
        const documentData = response.data;

        if (!documentData || !documentData.fileUrl) {
          console.error("Invalid document data");
          return;
        }

        // ✅ Detect type
        if (documentData.type === "video") {
          setIsVideo(true);
        } else if (documentData.title.endsWith(".pdf")) {
          setIsPdf(true);
        } else if (
          documentData.title.endsWith(".doc") ||
          documentData.title.endsWith(".docx") ||
          documentData.title.endsWith(".ppt") ||
          documentData.title.endsWith(".pptx")
        ) {
          setIsOffice(true);
        }

        setDocResponse(documentData);
        setFileUrl(documentData.fileUrl);
        fileUrl1 = documentData.fileUrl;

        // ✅ Study settings
        setStudySettings({
          school: documentData.school || "",
          department: documentData.department || "",
          levels: documentData.levels || [],
          type: documentData.isTestPaper ? "test" : "course",
          duration: documentData.duration || "",
          query: documentData.query || "",
        });

        // ✅ Fetch publisher
        fetchPublisherData(documentData.publisherId);
      } catch (error) {
        console.error("Error fetching document data:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchPublisherData = async (publisherId) => {
      try {
        const response = await axios.get(`${TRIGGER}/api/users/${publisherId}`);
        setPublisherResponse(response.data);
      } catch (error) {
        console.error("Error fetching publisher data:", error);
      }
    };

    const fetchUserData = async (userId) => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setIsSignedIn(false);
          return;
        }
        setIsSignedIn(true);
        const currentUserResponse = await axios.get(`${TRIGGER}/api/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCurrentUser(currentUserResponse.data);
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      fetchUserData(decoded.userId);
    }

    fetchDocumentData();
  }, [id, TRIGGER]);


  // useEffect(() => {
  //   // open study modal if coming from "?aiStudy=true"
  //   const params = new URLSearchParams(location.search);
  //   if (params.get("aiStudy") === "true") {
  //     const storedPayload = sessionStorage.getItem("aiStudyPayload");
  //     if (storedPayload) {
  //       const { parsedPages, studySettings } = JSON.parse(storedPayload);
  //       const chunks = createPageAwareChunks(parsedPages, 10000);
  //       setStudyChunks(chunks);
  //       setStudySettings(studySettings);
  //       setIsStudyModalOpen(true);
  //     }
  //   }
  // }, [location.search]);

  const toggleSidePanel = () => setIsSidePanelVisible((prev) => !prev);
  const handleTabChange = (event, newValue) => setActiveTab(newValue);
  const navigate = useNavigate();
  const closeModal = () => navigate('/');
  // const downloadFile = async () => { 
  //   await fetch(`${TRIGGER}/api/documents/${id}/download`, { method: "PATCH" });
  //   sessionStorage.setItem(`viewed-${id}`, "true");
  //   window.open(fileUrl, "_blank"); 
  // };

  const downloadFile = async () => {
    try {
      // Increment the download count
      await fetch(`${TRIGGER}/api/documents/${id}/download`, { method: "PATCH" });

      const link = document.createElement("a");
      link.href = fileUrl;
      
      link.download = docResponse.title; 

      document.body.appendChild(link);
      link.click();
      
      document.body.removeChild(link);

    } catch (error) {
      console.error("Error downloading file:", error);
    }
  };

  const handleAiStudy = async () => {
    if (isSignedIn) {
      try {
        if (!docResponse?.fileUrl) {
          alert("No file URL available for this document.");
          return;
        }

        setLoading1(true); // show loading overlay

        // 1️⃣ Fetch saved chunks from backend
        const { data } = await axios.get(`${TRIGGER}/api/documents/${docResponse._id}/chunks`);

        if (!data?.chunks || data.chunks.length === 0) {
          setLoading1(false);
          alert("No chunks available for this document.");
          return;
        }


        // 3️⃣ Pass chunks to modal
        setStudyChunks(data.chunks);
        setIsStudyModalOpen(true);

      } catch (err) {
        console.error("Error starting AI study:", err);
        alert("Failed to prepare study content. Please try again.");
      } finally {
        setLoading1(false); // hide loading overlay
      }
    } else {
      alert("Please sign in to use the AI study feature.");
    }
  };




  const goToPdfPage = (pageNum) => {
    const iframe = document.querySelector(".document-frame");
    if (iframe) {
      iframe.src = `${fileUrl}#page=${pageNum}`;
    }
  };

  // keep inside component 
  function createPageAwareChunks(parsedPages, targetCharCount = 6000) {
    const chunks = [];
    let currentText = "";
    let startPage = null;
    let endPage = null;

    parsedPages.forEach((page, idx) => {
      const text = page.text || "";

      if (startPage === null) startPage = page.pageNum;
      endPage = page.pageNum;

      // If adding this whole page would go over the limit,
      // split smartly at the nearest sentence end.
      if ((currentText + text).length > targetCharCount) {
        const remainingSpace = targetCharCount - currentText.length;

        // If the page is long, split within it
        if (remainingSpace > 0) {
          const splitIndex = findSentenceBoundary(text, remainingSpace);
          currentText += text.slice(0, splitIndex).trim();
          chunks.push({
            startPage,
            endPage,
            text: currentText.trim(),
          });

          // Start new chunk with leftover text
          currentText = text.slice(splitIndex).trim() + "\n";
          startPage = page.pageNum; // This leftover starts on same page
          endPage = page.pageNum;
        } else {
          // If no space left, push current and start fresh
          chunks.push({
            startPage,
            endPage,
            text: currentText.trim(),
          });
          currentText = text + "\n";
          startPage = page.pageNum;
          endPage = page.pageNum;
        }
      } else {
        // Safe to add whole page
        currentText += text + "\n";
      }

      // Last page case
      if (idx === parsedPages.length - 1 && currentText.trim().length > 0) {
        chunks.push({
          startPage,
          endPage,
          text: currentText.trim(),
        });
      }

    });

    return chunks;
  }

  /**
   * Finds the nearest sentence boundary before the limit.
   * This avoids cutting sentences in half.
   */
  function findSentenceBoundary(text, limit) {
    if (limit >= text.length) return text.length;
    const sub = text.slice(0, limit);
    const lastPeriod = sub.lastIndexOf(".");
    const lastExcl = sub.lastIndexOf("!");
    const lastQuest = sub.lastIndexOf("?");

    // Pick the furthest sentence-ending punctuation found
    const bestBreak = Math.max(lastPeriod, lastExcl, lastQuest);
    return bestBreak > 0 ? bestBreak + 1 : limit;
  }

  function onDocumentLoadSuccess({ numPages }) {
    console.log("PDF loaded with", numPages, "pages");
    setNumPages(numPages);
  }

  return (
    <div className="document-viewer">

      {loading1 && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <p>Preparing study mode...</p>
        </div>
      )}


    {!isSignedIn && <SignIn closeModal={closeModal} />}

 {/* Document Display */}
      <div className="viewer-container">
        {loading ? (
          <p className="loading-text">Loading document...</p>
        ) : fileUrl ? (
          isVideo ? (
            <video controls className="video-player">
              <source src={fileUrl} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          ) :  (
            <iframe
              src={`https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`}
              className="document-frame"
              title="Document Viewer"
              allowFullScreen
              onLoad={goToPdfPage(1)}
              frameBorder="0"
            />
          ) 
        ) : (
          <p className="error-text">No file available</p>
        )}
      </div>
      

      {/* AI Study Modal */}
      <AIStudyViewerModal
        isOpen={isStudyModalOpen}
        onClose={() => {setIsStudyModalOpen(false); setLoading1(false);}}
        chunks={studyChunks}
        studySettings={studySettings}
        onGoToPage={goToPdfPage}
      />



      {/* Side Panel */}
      {isSidePanelVisible && (
        <div className="side-panel">
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
          >
            <Tab label="Comments" />
            <Tab label="Contributors" />
          </Tabs>
          {activeTab === 0 && <CommentsSection documentId={id} />}
          {activeTab === 1 && (
            <ContributorsSection
              document={docResponse}
              user={currentUser}
              publisher={publisherResponse}
            />
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="action-buttons">
        <button className="toggle-button" onClick={toggleSidePanel}>
          {isSidePanelVisible ? "Full View" : "Contributions"}
        </button>
        <button className="download-button" onClick={downloadFile}>
          Download
        </button>
        {(isPdf || isOffice) && (
          <button className="study-button" onClick={handleAiStudy}>
            🤖 Study with AI
          </button>
        )}
      </div>
    </div>
  );
};

export default DocumentViewer;




      // {/* Document Display */}
      // <div className="viewer-container">
      //   {loading ? (
      //       <p className="loading-text">Loading document...</p>
      //   ) : (
      //       <>
      //           {fileUrl === "<file_url>" ? (
      //               <p className="error-text">No file available</p>

      //           ) : (
      //               isPdf ? (
      //                   <div className="pdf-viewer-container">
      //                       {/* Add a check for fileUrl here */}
      //                       {fileUrl && (
      //                           <Document
      //                               file={fileUrl}
      //                               onLoadSuccess={onDocumentLoadSuccess}
      //                           >
      //                               {Array.from(new Array(numPages), (el, index) => (
      //                                   <div key={`page-${index + 1}`}>
      //                                       <Page pageNumber={index + 1} />
      //                                       <p className="page-number">
      //                                           Page {index + 1} of {numPages}
      //                                       </p>
      //                                   </div>
      //                               ))}
      //                           </Document>
      //                       )}
      //                   </div>
      //               ) : isVideo ? (
      //                   <video controls className="video-player">
      //                       <source src={fileUrl} type="video/mp4" />
      //                       Your browser does not support the video tag.
      //                   </video>
      //               ) : (
      //                   <iframe
      //                       src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`}
      //                       className="document-frame"
      //                       title="Office Document Viewer"
      //                   />
      //               )
      //           )}
      //       </>
      //   )}
      // </div>