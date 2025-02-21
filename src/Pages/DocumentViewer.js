import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Tabs, Tab } from '@mui/material'; // Material-UI for the tab navigation
import axios from 'axios';
import CommentsSection from './CommentsSection';
import ContributorsSection from './ContributorsSection';
import { jwtDecode } from 'jwt-decode';

const DocumentViewer = () => {
  const { id } = useParams(); // Get document ID from the URL
  const [numPages, setNumPages] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isPdf, setIsPdf] = useState(true);
  const [fileUrl, setFileUrl] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [activeTab, setActiveTab] = useState(0); // 0: Comments, 1: Contributors
  const [isSidePanelVisible, setIsSidePanelVisible] = useState(true);
  const [docResponse, setDocResponse] = useState(null);
  const [publisherResponse, setPublisherResponse] = useState(null);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  // Fetch document data
  useEffect(() => {
    if (!id) {
      console.error("Document ID is undefined or not provided in the URL.");
      return;
    }
  
    const fetchDocumentData = async () => {
      try {
        // Check session storage to prevent multiple increments
        const viewed = sessionStorage.getItem(`viewed-${id}`);
        if (!viewed) {
          // Increment views
          await fetch(`${TRIGGER}/api/documents/${id}/view`, { method: 'PATCH' });
          sessionStorage.setItem(`viewed-${id}`, "true"); // Mark as viewed
        }
  
        // Fetch document details
        const response = await axios.get(`${TRIGGER}/api/documents/${id}`);
        const documentData = response.data;
        
        if (!documentData || !documentData.fileUrl) {
          console.error("Invalid document data or missing file URL.");
          return;
        }

        if(documentData.title.endsWith('.pdf')){
          setIsPdf(true);
        }else{
          setIsPdf(false);
        }
  
        setDocResponse(documentData);
        fetchPublisherData(documentData.publisherId); // Fetch publisher details
  
        // Load the file as a blob
        const fileResponse = await fetch(
          `${TRIGGER}/proxy?url=${encodeURIComponent(documentData.fileUrl)}`
        );
        const blob = await fileResponse.blob();
        const objectUrl = URL.createObjectURL(blob);
  
        setFileUrl(objectUrl);
      } catch (error) {
        console.error("Error fetching document data:", error);
      }
    };

    const fetchUserData = async (userId) => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No token found');
        }
  
        const currentUserResponse = await axios.get(`${TRIGGER}/api/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCurrentUser(currentUserResponse.data);
              
     
      } catch (error) {
        console.error('Error fetching user data:', error);
        if (error.message === 'No token found') {
        }
      } 
    };
  
    const fetchPublisherData = async (id) => {
      console.log("Publisher ID:", id);
      try {
        const response = await axios.get(`${TRIGGER}/api/users/${id}`);
        setPublisherResponse(response.data);
        console.log("Publisher Res:", publisherResponse);
      } catch (error) {
        console.error("Error fetching publisher data:", error);
      }
    };

    const token = localStorage.getItem('token');
    
    if (token) {
      const decoded = jwtDecode(token);
      fetchUserData(decoded.userId)
      
    }
  
    fetchDocumentData();
  }, [id]);
  
  // Toggle side panel visibility
  const toggleSidePanel = () => setIsSidePanelVisible((prev) => !prev);

  // Handle tab switching
  const handleTabChange = (event, newValue) => setActiveTab(newValue);

  // Scroll to a specific page (triggered by comments)
  const scrollToPage = (page) => {
    if (page >= 1 && page <= numPages) {
      setPageNumber(page);
    }
  };

  const containerStyle = {
    display: 'flex',
    flexDirection: isSidePanelVisible ? 'row' : 'column',
    height: '100vh',
    overflow: 'hidden',
  };

  const viewerStyle = {
    flex: 1,
    overflowY: 'auto',
    padding: '10px',
    backgroundColor: '#f9f9f9',
  };

  const sidePanelStyle = {
    display: isSidePanelVisible ? 'block' : 'none',
    width: '300px',
    overflowY: 'auto',
    borderLeft: '1px solid #ddd',
    backgroundColor: '#ffffff',
  };

  const toggleButtonContainerStyle = {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    zIndex: 1000,
  };

  const toggleButtonStyle = {
    padding: '10px 20px',
    borderRadius: '5px',
    border: 'none',
    cursor: 'pointer',
    backgroundColor: '#007bff',
    color: '#ffffff',
  };

  return (
    <div style={containerStyle}>
      {/* Document Viewer */}
      <div style={viewerStyle}>
        {fileUrl ? (
          isPdf ? (
            <iframe
              src={`${fileUrl}#toolbar=0`}
              width="100%"
              height="100%"
              style={{ border: 'none' }}
              title="Document Viewer"
            />
          ) : (
            <iframe
              src={`https://view.officeapps.live.com/op/embed.aspx?src=${fileUrl}`}
              width="100%"
              height="100%"
              style={{ border: 'none' }}
              title="Office Document Viewer"
            />
          )
        ) : (
          <p>Loading document...</p>
        )}
        <p>
          Page {pageNumber} of {numPages}
        </p>
      </div>

      {/* Side Panel */}
      <div style={sidePanelStyle}>
        <Tabs value={activeTab} onChange={handleTabChange} indicatorColor="primary" textColor="primary">
          <Tab label="Comments" />
          <Tab label="Contributors" />
        </Tabs>
        {activeTab === 0 && <CommentsSection scrollToPage={scrollToPage} documentId={id} />}
        {activeTab === 1 && (
          <ContributorsSection docId={id} document={docResponse} user={currentUser} publisher={publisherResponse} />
        )}
      </div>

      {/* Toggle Buttons */}
      <div style={toggleButtonContainerStyle}>
        <button style={toggleButtonStyle} onClick={toggleSidePanel}>
          {isSidePanelVisible ? 'Full View' : 'Contributions'}
        </button>
        <button style={toggleButtonStyle}>Download</button>
      </div>
    </div>
  );
};

export default DocumentViewer;
