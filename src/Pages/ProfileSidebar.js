import React from 'react'; 
import { googleLogout } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import './ProfileSidebar.css';

const ProfileSidebar = ({ 
  profileImage, name, bio, documentsContributed, badges, 
  email, title, recentActivity, location, 
  isFollowing, handleFollow, btnLoading, hideFollowButton, 
  followersCount, followingCount, userId
}) => {
  const navigate = useNavigate();
  const university = localStorage.getItem('university'); 

  // Handle logout
  const handleLogout = () => {
    googleLogout();
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    window.location.reload();
  };

  return (
    <div className="profile-sidebar">
      <div className="profile-header">
        <img
          src={profileImage || "https://via.placeholder.com/150"}
          alt="Profile"
          className="profile-image"
        />
        <h2 className="profile-name">{name}</h2>
        <p className="user-title">{title || 'Member'}</p>
        <p className="bio">{bio || 'No bio available'}</p>

        {hideFollowButton && (
          <button className="edit-profile-btn" onClick={() => navigate('/edit-profile')}>
            Complete Profile
          </button>
          
        )}

    
        {!hideFollowButton && (
          <button
            className={`follow-btn ${isFollowing ? "unfollow" : ""}`}
            onClick={handleFollow}
            disabled={btnLoading}
          >
            {btnLoading
              ? (isFollowing ? "Unfollowing..." : "Following...")
              : (isFollowing ? "Unfollow" : "Follow")}
          </button>
        )}


        {/* Followers & Following counts (clickable) */}
        <div className="follow-stats">
          <span 
            className="stat-link"
            onClick={() => navigate(`/profile/${userId}/followers`)}
          >
            👥 {followersCount} {followersCount === 1 ? "Follower" : "Followers"}
          </span>
          <span 
            className="stat-link"
            onClick={() => navigate(`/profile/${userId}/following`)}
          >
            ➡️ {followingCount} Following
          </span>
        </div>
      </div>



      <div className="profile-details">
        <h3>Basic Information</h3>
        <p><strong>Email:</strong> {email}</p>
        <p><strong>Location:</strong> {location || 'Not available'}</p>

        <h3>Achievements</h3>
        <p><strong>{documentsContributed}</strong> Documents Published</p>
        <p><strong>{badges}</strong> Badges Earned</p>

        <h3>Recent Activity</h3>
        <div className="recent-activity">
          {recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => (
              <p 
                key={index} 
                className="activity-item"
                onClick={() => navigate(`/documents/${activity.documentId}`)}
              >
                📄 {activity.title}
              </p>
            ))
          ) : (
            <p>No recent activity available.</p>
          )}
        </div>
      </div>

      <div className="profile-buttons">
        <button className="edit-profile-btn" onClick={() => navigate('/edit-profile')}>
          Edit Profile
        </button>
        <button className="logout-btn" onClick={handleLogout}>Log Out</button>
      </div>
    </div>
  );
};

export default ProfileSidebar;
