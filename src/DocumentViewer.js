import React, { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';

// Use a reliable CDN for PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = 
new URL(`//mozilla.github.io/pdf.js/build/pdf.worker.js`,
    import.meta.url
).toString();

const DocumentViewer = ({ file }) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [error, setError] = useState(null);

  // Create object URL for the PDF file
  const createObjectURL = (file) => {
    const binaryData = [file];
    return URL.createObjectURL(new Blob(binaryData));
  };

  // Handle document load success
  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  // Handle document load error
  const onDocumentLoadError = (error) => {
    console.error('Error loading PDF:', error);
    setError('Failed to load PDF document.');
  };

  useEffect(() => {
    // Clean up the object URL when the component unmounts
    const url = createObjectURL(file);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div>
      {error && <p>{error}</p>}
      <Document
        file={createObjectURL(file)}
        onLoadSuccess={onDocumentLoadSuccess}
        onLoadError={onDocumentLoadError}
      >
        <Page pageNumber={pageNumber} />
      </Document>
      <div>
        <button 
          disabled={pageNumber <= 1} 
          onClick={() => setPageNumber(pageNumber - 1)}
        >
          Previous
        </button>
        <button 
          disabled={pageNumber >= numPages} 
          onClick={() => setPageNumber(pageNumber + 1)}
        >
          Next
        </button>
        <p>Page {pageNumber} of {numPages}</p>
      </div>
    </div>
  );
};

export default DocumentViewer;
