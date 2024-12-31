import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { googleLogout } from '@react-oauth/google';
import axios from 'axios';
import ProfileSidebar from './ProfileSidebar';
import ContributionTracker from './ContributionTracker';
import ActivityFeed from './ActivityFeed';
import { jwtDecode } from 'jwt-decode';
import SignIn from '../Auth/SignIn';
import './ProfilePage.css';

const ProfilePage = () => {
  const { userId } = useParams(); // Get userId from the URL
  const [currentUser, setCurrentUser] = useState(null);
  const [viewedUser, setViewedUser] = useState(null); // The user being viewed (based on userId)
  const [isFollowing, setIsFollowing] = useState(false);
  const [theToken, setTheToken] = useState(null);
  const [userContent, setUserContent] = useState({
    documents: [],
    videos: [],
    blogPosts: [],
  });
  const [loading, setLoading] = useState(true); // Add loading state
  const navigate = useNavigate();

  // Combined useEffect for fetching current and viewed user
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No token found');
        }

        // Decode the token to get the current user information (e.g., user ID)
        setTheToken(token);
        const decoded = jwtDecode(token);
        const currentUserResponse = await axios.get(`http://localhost:5000/api/users/${decoded.userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCurrentUser(currentUserResponse.data);
        fetchUserContent(currentUserResponse.data._id);
              
        // Fetch the viewed user based on userId param
      if(userId){
        const viewedUserResponse = await axios.get(`http://localhost:5000/api/users/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setViewedUser(viewedUserResponse.data);



        // Check if the current user is following the viewed user
        if (currentUserResponse.data.following.includes(userId)) {
          setIsFollowing(true);
        }
       
        fetchUserContent(userId);

      }
      } catch (error) {
        console.error('Error fetching user data:', error);
        if (error.message === 'No token found') {
          // navigate('/signin'); // If there's no token, redirect to sign in
        }
      } finally {
        setLoading(false); // Stop loading when user data is fetched
      }
    };
    const fetchUserContent = async (userId) => {
      //Fetch user content
      try {
        const response = await axios.get(`http://localhost:3500/api/user/${userId}/content`);
        setUserContent(response.data); 
      } catch (error) {
        console.error("Error fetching user content:", error);
      } finally {
        setLoading(false);
      }
    };

    

    fetchUserData();
  }, [userId, navigate]); // Re-run if userId or navigate changes

  

  const handleFollow = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const decoded = jwtDecode(token);
        const currentUserId = decoded.userId;
        const url = isFollowing
        ? `http://localhost:5000/api/users/${viewedUser._id}/unfollow`
        : `http://localhost:5000/api/users/${viewedUser._id}/follow`;

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
              currentUserId, 
          })
        });
        if (response.ok) {
          setIsFollowing(!isFollowing); // Toggle follow state
        } else {
          const errorData = await response.json();
          console.error('Error updating follow status:', errorData.message);
        }
      }else{
        throw new Error('No token found');
      }
      
    } catch (error) {
      console.error('Error updating follow status:', error);
    }
  };


  // Guard against null userData and loading state
  if (loading) {
    return <div>Loading...</div>;
  }

  if (!currentUser && !viewedUser && !theToken) {
    return <SignIn closeModal={null}/>;
  }
  

 const documents = userContent.documents;
 const videos = userContent.videos;
 const blogPosts = userContent.blogPosts;

  return (
    <div style={{display: 'flex', overflowX: 'hidden', backgroundColor: 'black'}}>
      {/* Sidebar with user profile and stats */}
      {
      userId? (
          <ProfileSidebar 
          name={viewedUser.name}
          bio={viewedUser.bio}
          profileImage={viewedUser.picture}
          documentsContributed={viewedUser.documentsContributed}
          badges={viewedUser.badges}
          email={viewedUser.email}
          title={viewedUser.title}
          recentActivity={viewedUser.recentActivity}
          location={viewedUser.location}
          isFollowing={isFollowing}
          handleFollow={handleFollow}
          hideFollowButton={currentUser._id === viewedUser._id}/>
        ) : (
          <ProfileSidebar
        name={currentUser.name}
        bio={currentUser.bio}
        profileImage={currentUser.picture}
        documentsContributed={currentUser.documentsContributed}
        badges={currentUser.badges}
        email={currentUser.email}
        title={currentUser.title}
        recentActivity={currentUser.recentActivity}
        location={currentUser.location}
        isFollowing={isFollowing}
        handleFollow={handleFollow}
        hideFollowButton={false} 
      />
        )
      }
      
      {/* Main content area */}
      <div className="main-content">
        {/* Contribution Tracker */}
        <ContributionTracker documents={documents} videos={videos} blogPosts={blogPosts} />

        {/* Activity Feed */}
        {
          userId? (
            <ActivityFeed activities={viewedUser.recentActivity} />
          ) : (
            <ActivityFeed activities={currentUser.recentActivity} />
          )
        }
      </div>
    </div>
  );
};

export default ProfilePage;
