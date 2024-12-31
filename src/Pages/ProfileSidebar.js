import React from 'react';
import { googleLogout } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom'; // or `useNavigate` if using React Router v6
import './ProfileSidebar.css';

const ProfileSidebar = ({ 
  profileImage, name, bio, documentsContributed, badges, 
  email, title, recentActivity, location, isFollowing, handleFollow, hideFollowButton 
}) => {
  const navigate = useNavigate(); // or `useNavigate` for React Router v6

  // Handle the click event to route to the document
  const handleActivityClick = (documentId) => {
    navigate(`/documents/${documentId}`);
  };

  const handleLogout = () => {
    googleLogout();
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    // navigate('/');
    window.location.reload();
  };

  return (
    <div className="profile-sidebar">
      <div className="profile-header">
        <img
          src={profileImage || "https://via.placeholder.com/150"}
          alt="Profile"
        />
        <div>
          <h2>{name}</h2>
          <p>Bio: {bio || 'No bio available'}</p>
          <button onClick={handleFollow}>
              {isFollowing ? 'Unfollow' : 'Follow'}
          </button>
        </div>
      </div>

      <div className="profile-details">
        <h3>Basic Information</h3>
        <p><strong>Email:</strong> {email}</p>
        <p><strong>Location:</strong> {location || 'Not available'}</p>

        <h3>Achievements</h3>
        <p>Contributed <strong>{documentsContributed}</strong> documents</p>
        <p>Earned <strong>{badges}</strong> badges</p>

        <h3>Recent Activity</h3>
        <div className="recent-activity">
          {recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => (
              <p 
                key={index} 
                onClick={() => handleActivityClick(activity.documentId)} // Route on click
                style={{ cursor: 'pointer', color: '#007bff', textDecoration: 'underline' }}
              >
                <strong>Last uploaded:</strong> {activity.title}
              </p>
            ))
          ) : (
            <p>No recent activity available.</p>
          )}
          <div>
            <button onClick={() => {navigate('/editProfile')}} style={{marginRight: '15px'}}>Edit Profile</button>
            <button onClick={handleLogout}>Log Out</button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ProfileSidebar;
