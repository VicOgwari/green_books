import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import './DepartmentShelf.css';

// Import the Document and Departments type definitions
interface Document {
  title: string;
  imageUrl?: string; // Optional field
  department: string;
  school: string;
  fileUrl: string;
}

interface Departments {
  [department: string]: Document[];
}

const DepartmentShelf: React.FC = () => {
  const { school } = useParams<{ school: string }>(); // Get school from route params
  const [departments, setDepartments] = useState<Departments>({}); // Store departments and documents
  const [loading, setLoading] = useState<boolean>(true); // Loading state
  const [error, setError] = useState<string | null>(null); // Error state

  // Fetch documents from backend based on school
  useEffect(() => {
    const fetchDocuments = async () => {
        try {
            const response = await fetch(`/api/documents?school=${school}`);
            const data: Document[] = await response.json();

            console.log("📌 Received documents:", data); // ✅ Log response to verify

            // If no data is returned, show an error message
            if (!data.length) {
                console.warn("⚠️ No documents found for:", school);
                setDepartments({}); // ✅ Ensure departments are cleared
                setLoading(false);
                return;
            }

            // ✅ Sort documents into departments
            const sortedDocuments: Departments = data.reduce((acc, doc) => {
                const { department } = doc;
                if (!acc[department]) {
                    acc[department] = [];
                }
                acc[department].push(doc);
                return acc;
            }, {} as Departments);

            console.log("📌 Sorted Documents:", sortedDocuments); // ✅ Verify structure

            setDepartments({ ...sortedDocuments }); // ✅ Force React to detect state change
            setLoading(false);
        } catch (err: any) {
            console.error("❌ Fetch error:", err);
            setError(err.message);
            setLoading(false);
        }
    };

    fetchDocuments();
}, [school]); // ✅ Ensure it runs every time school changes


  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error loading documents: {error}</p>;

  return (
    <div className='department-shelf'>
      <h2>{school} Departments</h2>

      {
        Object.keys(departments).length > 0 ? (
          Object.keys(departments).map((departmentName, index) => (
            <div key={index} className='department-section'>
              <h3>{departmentName}</h3>
              <button>Add documents</button>
              <div className='documents-container'>
                  {departments[departmentName].length > 0 ? (
                      departments[departmentName].map((doc, docIndex) => (
                          <div key={docIndex} className='document'>
                              <img 
                                  src={doc.imageUrl || 'https://via.placeholder.com/100x100.png'} 
                                  alt={doc.title} 
                              />
                              <p>{doc.title}</p>
                              <button onClick={() => window.open(doc.fileUrl, '_blank')}>
                                  View Document
                              </button>
                          </div>
                      ))
                  ) : (
                      <p>No documents available in this department.</p>
                  )}
              </div>
            </div>
          ))
        ) : (
          <p>No departments available for {school}.</p>
        )
      }
    </div>
  );
};

export default DepartmentShelf;
