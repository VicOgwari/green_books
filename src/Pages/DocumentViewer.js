import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Tabs, Tab } from "@mui/material";
import axios from "axios";
import CommentsSection from "./CommentsSection";
import ContributorsSection from "./ContributorsSection";
import { jwtDecode } from "jwt-decode";
import "./DocumentViewer.css";

const DocumentViewer = () => {
  const { id } = useParams();
  const [fileUrl, setFileUrl] = useState("");
  const [isPdf, setIsPdf] = useState(true);
  const [isVideo, setIsVideo] = useState(false);
  const [isOffice, setIsOffice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [docResponse, setDocResponse] = useState(null);
  const [publisherResponse, setPublisherResponse] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [isSidePanelVisible, setIsSidePanelVisible] = useState(true);
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  useEffect(() => {
    if (!id) {
      console.error("Document ID is undefined.");
      return;
    }

    const fetchDocumentData = async () => {
      try {
        setLoading(true);
        const viewed = sessionStorage.getItem(`viewed-${id}`);
        if (!viewed) {
          await fetch(`${TRIGGER}/api/documents/${id}/view`, { method: "PATCH" });
          sessionStorage.setItem(`viewed-${id}`, "true");
        }

        const response = await axios.get(`${TRIGGER}/api/documents/${id}`);
        const documentData = response.data;

        if (!documentData || !documentData.fileUrl) {
          console.error("Invalid document data or missing file URL.");
          return;
        }

        // Detect file type
        if (documentData.type === "video") {
          setIsVideo(true);
          setIsPdf(false);
          setIsOffice(false);
        } else if (documentData.title.endsWith(".pdf")) {
          setIsPdf(true);
          setIsVideo(false);
          setIsOffice(false);
        } else if (documentData.title.endsWith(".doc") || documentData.title.endsWith(".docx") ||
                   documentData.title.endsWith(".ppt") || documentData.title.endsWith(".pptx")) {
          setIsOffice(true);
          setIsPdf(false);
          setIsVideo(false);
        } else {
          setIsPdf(false);
          setIsVideo(false);
          setIsOffice(false);
        }

        setDocResponse(documentData);
        fetchPublisherData(documentData.publisherId);
        setFileUrl(documentData.fileUrl);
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
        if (!token) throw new Error("No token found");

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
  }, [id]);

  const toggleSidePanel = () => setIsSidePanelVisible((prev) => !prev);
  const handleTabChange = (event, newValue) => setActiveTab(newValue);

  const downloadFile = () => {
    window.open(fileUrl, "_blank");
  };

  return (
    <div className="document-viewer">
      {/* Document Viewer */}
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
            <iframe src={`${fileUrl}#toolbar=0`} className="document-frame" title="PDF Viewer" />
          ) 
        ) : (
          <p className="error-text">No file available</p>
        )}
      </div>

      {/* Side Panel */}
      {isSidePanelVisible && (
        <div className="side-panel">
          <Tabs value={activeTab} onChange={handleTabChange} indicatorColor="primary" textColor="primary">
            <Tab label="Comments" />
            <Tab label="Contributors" />
          </Tabs>
          {activeTab === 0 && <CommentsSection documentId={id} />}
          {activeTab === 1 && <ContributorsSection document={docResponse} user={currentUser} publisher={publisherResponse} />}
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
      </div>
    </div>
  );
};

export default DocumentViewer;
