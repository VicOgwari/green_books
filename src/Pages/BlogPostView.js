import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faThumbsUp, faThumbsDown, faShare, faImage, faComment } from '@fortawesome/free-solid-svg-icons';
import { useParams } from 'react-router-dom';
import './BlogPostView.css';
import { jwtDecode } from 'jwt-decode';
import { Helmet } from "react-helmet-async"; 
import logo from "../Assets/logo512.png";
import SignIn from '../Auth/SignIn';
import MetaTags from '../Middleware/MetaTags';
import { requestPermission } from '../friebaseConfig';


const BlogPostView = () => {
  const [blogData, setBlogData] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSignedIn, setSignedIn] = useState(false)
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [userReaction, setUserReaction] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [userId, setUserId] = useState(null);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const { slugAndId } = useParams();
  const blogId = slugAndId.split('-').pop(); 

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userName = localStorage.getItem('userName');

    requestPermission();
    if (userName) setViewer(userName);
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded.userId);
      setSignedIn(true);
    }

    // let lastScroll = 0;

  // window.addEventListener('scroll', () => {
  //   const currentScroll = window.pageYOffset;
  //   const toolbar = document.querySelector('.toolbar');
    
  //   if (currentScroll > lastScroll) {
  //     toolbar.style.transform = 'translateY(100%)'; // Hide
  //   } else {
  //     toolbar.style.transform = 'translateY(0)'; // Show
  //   }
  //   lastScroll = currentScroll;
  // });

    const fetchBlogPost = async () => {
      try {
        const response = await fetch(`${TRIGGER}/api/blogs/${blogId}`);
        if (response.ok) {
          const data = await response.json();
          setBlogData(data);
          setLikes(data.likeCount || 0);
          setDislikes(data.dislikeCount || 0);
          // Set user reaction based on whether the user has liked or disliked the post
          if (data.likedBy.includes(userId)) setUserReaction('like');
          else if (data.dislikedBy.includes(userId)) setUserReaction('dislike');
        } else {
          console.error("Failed to fetch blog post.");
        }

        
      } catch (error) {
        console.error("Error fetching blog post:", error);
      }

    };

    const incrementViewCount = async () => {
      try {
        await fetch(`${TRIGGER}/api/blogs/${blogId}/view`, { method: 'PATCH' });
      } catch (error) {
        console.error("Error updating view count:", error);
      }
    };

    const viewed = sessionStorage.getItem(`viewed-${userId}`);
        if (!viewed) {
          // Increment views
          incrementViewCount();
          sessionStorage.setItem(`viewed-${userId}`, "true"); // Mark as viewed
    }
   

    const fetchComments = async () => {
      try {
        const response = await fetch(`${TRIGGER}/api/blogs/${blogId}/comments`);
        if (response.ok) {
          const data = await response.json();
          setComments(data.reverse());
        } else {
          console.error("Failed to fetch comments");
        }
      } catch (error) {
        console.error("Error fetching comments:", error);
      }
    };

    
    fetchBlogPost();
    fetchComments();
  }, [blogId, userId]);

  const handleReaction = async (reaction) => {
    if (reaction === userReaction) return; // No-op if the user is repeating the same action

    try {
      const endpoint = reaction === 'like' ? `${blogId}/like` : `${blogId}/dislike`;
      const response = await fetch(`${TRIGGER}/api/blogs/${endpoint}`, { 
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`, 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, reaction })
      });

      const data = await response.json();
      setLikes(data.likeCount);
      setDislikes(data.dislikeCount);
      setUserReaction(reaction);
    } catch (error) {
      console.error(`Error updating ${reaction} status:`, error);
    }
  };

  const handleAddComment = async () => {
    if (newComment.trim() === '') return;

    try {
      const response = await fetch(`${TRIGGER}/api/blogs/${blogId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newComment, author: viewer ? viewer : 'Anonymous', authorId : userId }),
      });

      if (response.ok) {
        const addedComment = await response.json();
        setComments((prevComments) => [addedComment, ...prevComments]); // Add the new comment at the beginning
        setNewComment('');
      }
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const handleShare = () => {
    const shareData = {
      title: blogData.title,
      text: blogData.content.slice(0, 100) + "...",
      url: window.location.href,
    };
  
    if (navigator.share) {
      navigator.share(shareData)
        .then(() => console.log('Blog post shared successfully'))
        .catch((error) => console.error('Error sharing:', error));
    } else {
      const encodedUrl = encodeURIComponent(shareData.url);
      const twitterUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(shareData.text)}`;
      const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
      const linkedInUrl = `https://www.linkedin.com/shareArticle?mini=true&url=${encodedUrl}&title=${encodeURIComponent(shareData.title)}`;
  
      const platform = prompt('Share on: Twitter, Facebook, LinkedIn');
      switch (platform.toLowerCase()) {
        case 'twitter':
          window.open(twitterUrl, '_blank');
          break;
        case 'facebook':
          window.open(facebookUrl, '_blank');
          break;
        case 'linkedin':
          window.open(linkedInUrl, '_blank');
          break;
        default:
          alert('Platform not recognized.');
      }
    }
  };
  
  const openModal = () => {
    setIsModalOpen(true);
  };
  
  const closeModal = () => {
    setIsModalOpen(false);
  };


  const toggleCommentsVisibility = () => {
    setShowComments(!showComments);
  };



  return (
    <div className="blog-post-container">
      {/* ✅ Helmet for SEO & Social Media Metadata */}
      {blogData && (

        // <Helmet>
        //   <title>{blogData.title} - Green Books</title>
        //   <meta property="og:title" content={blogData.title} />
        //   <meta property="og:description" content={blogData.content.slice(0, 150)} />
        //   <meta property="og:image" content={blogData.images?.[0]?.url || logo} />
        //   <meta property="og:image:width" content="1200" />
        //   <meta property="og:image:height" content="630" />
        //   <meta property="og:url" content={`https://greenbooks.co.ke/blog/${blogId}`} />
        //   <meta name="twitter:card" content="summary_large_image" />
        //   <meta name="twitter:title" content={blogData.title} />
        //   <meta name="twitter:description" content={blogData.content.slice(0, 150)} />
        //   <meta name="twitter:image" content={blogData?.images?.[0]?.url || logo} />
        //   <meta name="twitter:image:width" content="1200" />
        //   <meta name="twitter:image:height" content="630" />
        // </Helmet>
        <MetaTags
        title={blogData.title}
        description={blogData.content.slice(0, 200)}
        image={blogData.images?.[0]?.url || logo}
        name={blogData.author}/>
        
       
        
      )}
  
      {/* Header */}
      <div className="blog-header">
        <h1>{blogData?.title}</h1>
        <p>✍️ By {blogData?.author}</p>
      </div>
  
      {isModalOpen && <SignIn closeModal={closeModal} />}
  
      {/* Content */}
      <div className="blog-content" dangerouslySetInnerHTML={{ __html: blogData?.content }} />
  
      {/* Interaction Bar */}
      <div className="blog-toolbar">
        <button onClick={isSignedIn ? () => handleReaction("like") : openModal}>
          <FontAwesomeIcon icon={faThumbsUp} /> {likes} Likes
        </button>
        <button onClick={isSignedIn ? () => handleReaction("dislike") : openModal}>
          <FontAwesomeIcon icon={faThumbsDown} /> {dislikes} Dislikes
        </button>
        <button onClick={handleShare}>
          <FontAwesomeIcon icon={faShare} /> Share
        </button>
        <button onClick={() => setShowComments(!showComments)}>
          <FontAwesomeIcon icon={faComment} /> {showComments ? "Hide" : "Show"} Comments
        </button>
      </div>
  
      {/* Comments Section */}
      {showComments && (
        <div className="comments-section">
          <h2>Comments</h2>
          <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a comment..."></textarea>
          <button onClick={isSignedIn ? handleAddComment : openModal}>Add Comment</button>
  
          <div className="comments-list">
            {comments?.reverse().map((comment, index) => (
              <div key={index} className="comment">
                <p>{comment.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogPostView;
