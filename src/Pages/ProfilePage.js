import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import ProfileSidebar from './ProfileSidebar';
import ContributionTracker from './ContributionTracker';
import SignIn from '../Auth/SignIn';
import LoadingScreen from './LoadingScreen';
import './ProfilePage.css';

const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const [currentUser, setCurrentUser] = useState(null);
  const [viewedUser, setViewedUser] = useState(null);
  const [userContent, setUserContent] = useState({ documents: [], videos: [], blogPosts: [] });
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false); 

  // 🔐 Fetch current user
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('Token not found');

        const decoded = jwtDecode(token);
        const { data } = await axios.get(`${TRIGGER}/api/users/${decoded.userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setCurrentUser(data);

        // Save details
        localStorage.setItem('university', data.university || '');
        localStorage.setItem('bio', data.bio || '');
        localStorage.setItem('phone', data.phone || '');
        localStorage.setItem('school', data.school || '');
        localStorage.setItem('department', data.department || '');
        localStorage.setItem('location', data.location || '');

        // If no `userId` in URL, load your own content
        if (!userId) {
          fetchUserContent(data._id);
        }

        console.log("✅ Current user loaded:", data);
      } catch (error) {
        console.error('❌ Error fetching current user:', error);
      }
    };

    fetchCurrentUser();
  }, [userId, TRIGGER]);

  // 📦 Fetch viewed user and their content (when applicable)
  useEffect(() => {
    if (!userId || !currentUser) return;

    const fetchViewedUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get(`${TRIGGER}/api/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setViewedUser(data);
        setIsFollowing(currentUser.following?.includes(userId));
        setFollowersCount(data.followers ? data.followers.length : 0);
        setFollowingCount(data.following ? data.following.length : 0);
        fetchUserContent(userId);

        console.log("👀 Viewing profile of:", data.name);
      } catch (error) {
        console.error('❌ Error fetching viewed user:', error);
      }
    };

    fetchViewedUser();
  }, [userId, currentUser, TRIGGER]);

  // 📚 Fetch contributions
  const fetchUserContent = async (id) => {
    try {
      const { data } = await axios.get(`${TRIGGER}/api/user/${id}/content`);
      setUserContent(data);
      setLoading(false);
      console.log("📚 User content fetched:", data);
    } catch (error) {
      console.error("❌ Error fetching user content:", error);
      setLoading(false);
    }
  };

  const closeModal = () => navigate('/');

  const handleFollow = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const decoded = jwtDecode(token);

      setBtnLoading(true); 

      const { data } = await axios.post(
        `${TRIGGER}/api/users/${userId}/follow`,
        { currentUserId: decoded.userId, fcmToken: localStorage.getItem("fcmToken") }
      );

      setIsFollowing(data.isFollowing);
      setFollowersCount(data.followersCount);
      setFollowingCount(data.followingCount);
    } catch (error) {
      console.error("❌ Error toggling follow:", error);
    } finally {
      setBtnLoading(false); // reset
    }
  };




  // inside ProfilePage
  if (!localStorage.getItem("token")) {
    return <SignIn closeModal={closeModal} />;
  }

  if (loading) return <LoadingScreen />;


  const isOwnProfile = !userId || currentUser?._id === viewedUser?._id;

  const user = viewedUser || currentUser;

  return (
    <div className="profile-page">
      <div className="profile-sidebar-container">
        <ProfileSidebar
          name={user.name}
          bio={user.bio}
          profileImage={user.picture}
          documentsContributed={user.documentsContributed}
          badges={user.badges}
          email={user.email}
          title={user.title}
          recentActivity={user.recentActivity}
          location={user.location}
          isFollowing={isFollowing}
          btnLoading={btnLoading}
          handleFollow={handleFollow}
          hideFollowButton={isOwnProfile}
          followersCount={followersCount}
          followingCount={followingCount}
          userId={user._id}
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
