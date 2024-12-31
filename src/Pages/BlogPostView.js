import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faThumbsUp, faThumbsDown, faShare, faImage, faComment } from '@fortawesome/free-solid-svg-icons';
import { useParams } from 'react-router-dom';
import './BlogPostView.css';
import { jwtDecode } from 'jwt-decode';

const BlogPostView = () => {
  const [blogData, setBlogData] = useState(null);
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [userReaction, setUserReaction] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [userId, setUserId] = useState(null);
  const { blogId } = useParams();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userName = localStorage.getItem('userName');

    if (userName) setViewer(userName);
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded.userId);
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
        const response = await fetch(`http://localhost:3500/api/blogs/${blogId}`);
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
        await fetch(`http://localhost:3500/api/blogs/${blogId}/view`, { method: 'PATCH' });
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
        const response = await fetch(`http://localhost:3500/api/blogs/${blogId}/comments`);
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
      const response = await fetch(`http://localhost:3500/api/blogs/${endpoint}`, { 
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
      const response = await fetch(`http://localhost:3500/api/blogs/${blogId}/comment`, {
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
  


  const toggleCommentsVisibility = () => {
    setShowComments(!showComments);
  };

  return (
    <div className="blog-post-view" style={{ backgroundColor: blogData?.backgroundColor || '#ffffff' }}>
     
      <div className="toolbar">
          <button className="action-btn" onClick={toggleCommentsVisibility}>
            <FontAwesomeIcon icon={faComment} /> {showComments ? 'Hide Comments' : 'Show Comments'}
          </button>
          <button 
            className={`like-button ${userReaction === 'like' ? 'active' : ''}`}
            onClick={() => handleReaction('like')}
          >
            <FontAwesomeIcon icon={faThumbsUp} /> {likes}
          </button>
          <button 
            className={`dislike-button ${userReaction === 'dislike' ? 'active' : ''}`}
            onClick={() => handleReaction('dislike')}
          >
            <FontAwesomeIcon icon={faThumbsDown} /> {dislikes}
          </button>
          <button 
            className="share-button"
            onClick={handleShare}
          >
            <FontAwesomeIcon icon={faShare} /> Share
          </button>
      </div>
      <div className="content-section">
        <div className="blog-canvas">
          {blogData ? (
            <>
              <div className="blog-title-box">
                <h1 className="blog-title">{blogData.title}</h1>
              </div>
              <div className="blog-content" dangerouslySetInnerHTML={{ __html: blogData.content }} />
            </>
          ) : (
            <p>Loading blog post...</p>
          )}
        </div>
  
        {showComments && (
          <div className="comments-section">
            <h2>Comments</h2>
            <div className="add-comment">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
              />
              <button onClick={handleAddComment}>Add Comment</button>
            </div>
            <div className="comments-list">
              {comments.map((comment, index) => (
                <div key={index} className="comment">
                  <p>{comment.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
  
  
};

export default BlogPostView;
