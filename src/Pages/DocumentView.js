import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './DocumentView.css'

const DocumentView = () => {
  const { slugAndId } = useParams();
    const id = slugAndId.split('-').pop(); 
  const [document, setDocument] = useState(null);

  useEffect(() => {
    const fetchDocument = async () => {
      try {
        const response = await axios.get(`/api/documents/${id}`);
        setDocument(response.data);
      } catch (error) {
        console.error('Error fetching document:', error);
      }
    };

    fetchDocument();
  }, [id]);

  
  return (
    <div>
      {document ? (
        <div>
          <h2>{document.title}</h2>
          {/* Render the document or provide a download link */}
          <a href={document.fileUrl} target="_blank" rel="noopener noreferrer">
            View Document
          </a>
        </div>
      ) : (
        <p>Loading document...</p>
      )}
    </div>
  );
};

export default DocumentView;
