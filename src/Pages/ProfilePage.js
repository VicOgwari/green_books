import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import ProfileSidebar from './ProfileSidebar';
import ContributionTracker from './ContributionTracker';
import ActivityFeed from './ActivityFeed';
import SignIn from '../Auth/SignIn';
import LoadingScreen from './LoadingScreen';
import './ProfilePage.css';

const ProfilePage = () => {
  const { userId } = useParams();
  const [currentUser, setCurrentUser] = useState(null);
  const [viewedUser, setViewedUser] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [userContent, setUserContent] = useState({ documents: [], videos: [], blogPosts: [] });
  const [loading, setLoading] = useState(true);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No token found');

        const decoded = jwtDecode(token);
        const response = await axios.get(`${TRIGGER}/api/users/${decoded.userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setCurrentUser(response.data);
        localStorage.setItem('university', currentUser.university);
        localStorage.setItem('bio', currentUser.bio);
        localStorage.setItem('phone', currentUser.phone);
        localStorage.setItem('school', currentUser.school);
        localStorage.setItem('department', currentUser.department);
        localStorage.setItem('location', currentUser.location);
        fetchUserContent(response.data._id);
      } catch (error) {
        console.error('Error fetching current user:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (!userId) return;

    const fetchViewedUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`${TRIGGER}/api/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setViewedUser(response.data);
        setIsFollowing(currentUser?.following.includes(userId));
        fetchUserContent(userId);
      } catch (error) {
        console.error('Error fetching viewed user:', error);
      }
    };

    fetchViewedUser();
  }, [userId, currentUser]);

  const fetchUserContent = async (id) => {
    try {
      const response = await axios.get(`${TRIGGER}/api/user/${id}/content`);
      setUserContent(response.data);
    } catch (error) {
      console.error("Error fetching user content:", error);
    }
  };

  const closeModal = () => {
    navigate('/');
  };

  if (loading) return <LoadingScreen />;
  if (!currentUser && !viewedUser) return <SignIn closeModal={closeModal} />;

  return (
    <div className="profile-page">
  <div className="profile-sidebar-container">
    <ProfileSidebar
      name={viewedUser ? viewedUser.name : currentUser.name}
      bio={viewedUser ? viewedUser.bio : currentUser.bio}
      profileImage={viewedUser ? viewedUser.picture : currentUser.picture}
      documentsContributed={viewedUser ? viewedUser.documentsContributed : currentUser.documentsContributed}
      badges={viewedUser ? viewedUser.badges : currentUser.badges}
      email={viewedUser ? viewedUser.email : currentUser.email}
      title={viewedUser ? viewedUser.title : currentUser.title}
      recentActivity={viewedUser ? viewedUser.recentActivity : currentUser.recentActivity}
      location={viewedUser ? viewedUser.location : currentUser.location}
      isFollowing={isFollowing}
      handleFollow={() => {}}
      hideFollowButton={!viewedUser || currentUser?._id === viewedUser._id}
    />
  </div>

  <div className="profile-main-content">
    <ContributionTracker
      documents={userContent.documents}
      videos={userContent.videos}
      blogPosts={userContent.blogPosts}
    />
  </div>
</div>

  );
};

export default ProfilePage;
