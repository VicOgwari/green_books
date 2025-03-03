import { jwtDecode } from 'jwt-decode';
import React, { useState, useEffect } from 'react';

const ContributorsSection = ({ docId, document, user, publisher }) => {
  const [contributions, setContributions] = useState([
    { title: 'Supporting Document 1', link: '/some/link1' },
    { title: 'Research Paper on Topic X', link: '/some/link2' }
  ]);
  const [newContribution, setNewContribution] = useState('');
  const [newDocument, setNewDocument] = useState(null); // For document uploads
  const [isMutualFollow, setIsMutualFollow] = useState(false);
  const TRIGGER = process.env.REACT_APP_TRIGGER;


  // Check mutual follow status (publisher and current user)
  useEffect(() => {
    console.log(document)
    const isFollowing =
      publisher.followers.includes(user._id) &&
      user.followers.includes(publisher._id);
    setIsMutualFollow(isFollowing);
  }, [document, user]);

  // Handle adding a new link contribution
  const handleContributionSubmit = () => {
    if (newContribution.trim() !== '') {
      setContributions([...contributions, { title: newContribution, link: '/new/link' }]);
      setNewContribution('');
    }
  };

  // Handle document upload
  const handleDocumentUpload = async (e) => {
    e.preventDefault();

    if (newDocument && isMutualFollow) {
      const formData = new FormData();
      formData.append('file', newDocument);
      
      try {
        const response = await fetch(`/api/documents/${docId}/support`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${user.token}`
          },
          body: formData
        });
        if (response.ok) {
          alert('Document uploaded successfully!');
        } else {
          alert('Failed to upload document.');
        }
      } catch (error) {
        console.error('Error uploading document:', error);
      }

      setNewDocument(null);
    } else {
      alert('Please follow the publisher and get followed back to upload supporting documents.');
    }
  };

  // Handle follow request to gain permission
  const followPublisher = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      const decoded = jwtDecode(token);
      const currentUserId = decoded.userId;

      try {
        await fetch(`${TRIGGER}/api/users/${currentUserId}/follow/${document.publisherId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${user.token}`
          },
        });
        alert('Follow request sent!');
      } catch (error) {
        console.error('Failed to follow publisher', error);
      }
    }
    
  };

  return (
    <div>
      <h3>Contributors</h3>

      {/* Display current contributions */}
      <ul>
        {contributions.map((contribution, index) => (
          <li key={index}>
            <a href={contribution.link} target="_blank" rel="noopener noreferrer">
              {contribution.title}
            </a>
          </li>
        ))}
      </ul>

      {/* Contribution: Add new link */}
      <input
        type="text"
        value={newContribution}
        onChange={(e) => setNewContribution(e.target.value)}
        placeholder="Add a supporting document link..."
        style={{ width: '100%', marginTop: '10px', padding: '5px' }}
      />
      
      <button 
      onClick={handleContributionSubmit}>
         Submit Link
      </button>

      {/* Contribution: Upload supporting document */}
      {document.publisherId === user._id || isMutualFollow ? (
        <>
          <input
            type="file"
            onChange={(e) => setNewDocument(e.target.files[0])}
            style={{ display: 'block', marginTop: '10px' }}
          />
          <button onClick={handleDocumentUpload}>Upload Document</button>
        </>
      ) : (
        <button onClick={followPublisher}>Follow to Request Permission</button>
      )}
    </div>
  );
};

export default ContributorsSection;
