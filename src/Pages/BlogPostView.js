import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faThumbsUp, faThumbsDown, faShare, faImage, faComment } from '@fortawesome/free-solid-svg-icons';
import { useParams } from 'react-router-dom';
import './BlogPostView.css';
import { jwtDecode } from 'jwt-decode';
import { Helmet } from "react-helmet-async"; 
import { useNavigate } from 'react-router-dom';
import logo from "../Assets/logo512.png";
import SignIn from '../Auth/SignIn';
import MetaTags from '../Middleware/MetaTags';
import { requestPermission } from '../friebaseConfig';
import Modal from "react-modal";
import MpesaPayment from "../MpesaPayment";
import PayPalCheckoutButton from '../PayPalCheckoutButton';
import { format } from 'date-fns';
import BlogAnalysisModal from "../BlogAnalysisModal";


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
  const [showPayPal, setShowPayPal] = useState(false); 
  const [showMpesa, setShowMpesa] = useState(false); 
  const [showBlogAnalysis, setShowBlogAnalysis] = useState(false);
  const [similarPosts, setSimilarPosts] = useState([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loadingCategory, setLoadingCategory] = useState(null); 
  const [subscribedSchools, setSubscribedSchools] = useState(
      JSON.parse(localStorage.getItem("subscribedSchools")) || []
    );
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const { slugAndId } = useParams();
  const blogId = slugAndId.split('-').pop(); 
  const navigate = useNavigate();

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

    // if (blogData.content.includes("paypal-button-container")) {
    //   const scriptExists = document.querySelector('script[src*="paypal.com/sdk/js"]');
    //   if (!scriptExists) {
    //     const script = document.createElement("script");
    //     script.src = "https://www.paypal.com/sdk/js?client-id=AeF1Dks1qDOznoVCvrj5hH517xUDser6E5kCtlVHb6kmwbHR4iudcI7OOqS0fMey0MYMUBwIxM5_W2e4&currency=USD";
    //     script.async = true;
    //     script.onload = () => {
    //       // You may optionally re-render PayPal button manually here if needed
    //     };
    //     document.body.appendChild(script);
    //   }
    // }

    

  }, [blogId, userId]);

  useEffect(() => {
    if (!blogData?._id || !blogData.category) return;

    const fetchSimilar = async () => {
      try {
        const response = await fetch(
          `${TRIGGER}/api/blogs/similar?category=${encodeURIComponent(
            blogData.category
          )}&exclude=${blogData._id}`
        );

        if (response.ok) {
          const data = await response.json();
          setSimilarPosts(data);
        } else {
          console.error("Failed to fetch similar posts");
        }
      } catch (err) {
        console.error("Error fetching similar posts:", err);
      }
    };

   
    fetchSimilar();
  }, [blogData?._id, blogData?.category]);

  useEffect(() => {
    let lastScroll = 0;
    const onScroll = () => { /* ... */ };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const userId = jwtDecode(token).userId;

    const fetchSubscriptions = async () => {
      try {
        const res = await fetch(`${TRIGGER}/subscriptions/${userId}`);
        if (!res.ok) throw new Error("Failed to fetch subscriptions");
        const data = await res.json();
        setSubscribedSchools(data.subscriptions || []);
      } catch (err) {
        console.error("Failed to load subscriptions:", err);
      }
    };

    fetchSubscriptions();
  }, []);





   async function handleToggleSubscription({ topic, isSubscribed }) {
    const fcmToken = localStorage.getItem("fcmToken");
    if (!fcmToken) {
      requestPermission();
      return alert("Please allow notifications first.");
    }

    const token = localStorage.getItem("token");
    const userId = token ? jwtDecode(token).userId : null;

    const action = isSubscribed ? "unsubscribe" : "subscribe";

    try {
      setLoadingCategory(topic); 

      const res = await fetch(`${TRIGGER}/subscriptions/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fcmToken, topic, action, userId }),
      });

      if (!res.ok) throw new Error("Failed to toggle subscription");

      // Update UI only after success
      setSubscribedSchools(prev =>
        action === "subscribe"
          ? [...prev, topic]
          : prev.filter(s => s !== topic)
      );
    } catch (err) {
      console.error("Subscription error:", err);
      alert("⚠️ Something went wrong. Please try again.");
    } finally {
      setLoadingCategory(null); // re-enable button
    }
  }
  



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
      text: blogData.seoDescription + `\n\nRead more at:`,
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

  const createPost = () => {
    localStorage.removeItem("blogId");
    window.open(`/blogEditor`, '_blank');
  };

  const generateSlug = (title) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const openPost = (post) => {
    const slug = generateSlug(post.title);
    window.open(`/blog-post/${slug}-${post._id}`, '_self');
  };

  const toggleCommentsVisibility = () => {
    setShowComments(!showComments);
  };

  const postDate = blogData?.createdAt
    ? format(new Date(blogData.createdAt), 'MMM d, yyyy')
    : '';
  const wpm = blogData?.content
    ? Math.ceil(blogData.content.split(' ').length / 200)
    : 1;
  const readingTime = `${wpm < 1 ? 1 : wpm} min`;

  const topicify = (str = "") =>
  str.toLowerCase().trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_\-~.]/g, ""); // FCM-safe


  const insertAdsIntoContent = (htmlContent) => {
    if (!htmlContent) return '';
    
    // The HTML for the in-article ad unit
    const adHtml = `
      <div class="in-article-ad" style="margin: 20px 0; text-align: center;">
          <ins class="adsbygoogle"
            style="display:block; text-align:center;"
            data-ad-layout="in-article"
            data-ad-format="fluid"
            data-ad-client="ca-pub-7845351650024998"
            data-ad-slot="5974461927"></ins>
          <p style="font-size: 12px; color: #888; font-style: italic;">Advertisement</p>
      </div>`;

    // Split the content by paragraphs
    const paragraphs = htmlContent.split('</p>');
    let newContent = '';
    
    // Insert the ad after the 3rd paragraph
    const adPosition = 3;

    paragraphs.forEach((paragraph, index) => {
      newContent += paragraph + '</p>';
      if (index === adPosition) {
        newContent += adHtml;
      }
    });

    return newContent;
  };


  const contentWithAds = insertAdsIntoContent(blogData?.content);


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
        <p>
          ✍️ By{" "}
          <span
            className="blog-author-link"
            onClick={(e) => {
              e.stopPropagation();
              if (blogData?.authorId) navigate(`/profile/${blogData.authorId}`);
            }}
          >
            {blogData?.author || "Unknown Author"}
          </span>{" "}     
          <span className="separator">• </span> {postDate}    
          <span className="separator">  • </span>{readingTime} read
        </p>

        <div className="blog-title-subscribe">
          <h1>{blogData?.title}</h1>
        </div>

      </div>
      


      {isModalOpen && <SignIn closeModal={closeModal} />}

      {/* Blog Analysis Modal */}
      {showBlogAnalysis && (
        <BlogAnalysisModal
          isOpen={showBlogAnalysis}
          onClose={() => setShowBlogAnalysis(false)}
          blogHtml={blogData?.content}
        />
      )}
       {/* PayPal Modal */}
      <Modal
        isOpen={showPayPal}
        onRequestClose={() => setShowPayPal(false)}
        style={{
          content: {
            maxWidth: '500px',
            maxHeight: '500px',
            margin: 'auto',
            padding: '20px',
            borderRadius: '10px',
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            background: 'linear-gradient(135deg,rgb(240,240,240) 0%,rgb(240,240,255) 100%)',
          }
        }}
      >
        <button onClick={() => setShowPayPal(false)} style={{ float: 'right' }}>✖️</button>
        <PayPalCheckoutButton />
      </Modal>

      {/* Mpesa Modal */}
      <Modal
        isOpen={showMpesa}
        onRequestClose={() => setShowPayPal(false)}
        style={{
          content: {
            maxWidth: '500px',
            maxHeight: '500px',
            margin: 'auto',
            padding: '20px',
            borderRadius: '10px',
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            background: 'linear-gradient(135deg,rgb(240,240,240) 0%,rgb(240,240,255) 100%)',
          }
        }}
      >
        <button onClick={() => setShowMpesa(false)} style={{ float: 'right' }}>✖️</button>
        <MpesaPayment />
      </Modal>

  
      {/* Content */}
      <div className="blog-content" dangerouslySetInnerHTML={{ __html: contentWithAds }} />

      <div className="blog-title-subscribe" style={{ justifyContent: "center", marginBottom: '20px' }}>
        {blogData?.category && (
            <button
            className="subscribe-btn"
            disabled={loadingCategory === blogData.category}
            onClick={isSignedIn ? () =>
              handleToggleSubscription({ topic: topicify(blogData.category), isSubscribed: subscribedSchools.includes(topicify(blogData.category)) })
              : () => setIsModalOpen(true)}
          >
            {loadingCategory === blogData.category
              ? "⏳ Updating..."
              : subscribedSchools.includes(topicify(blogData.category))
              ? "🔕 Unsubscribe"
              : "🔔 Subscribe"}
          </button>
        )}
      </div>
      {similarPosts.length > 0 && (
        <div className="similar-posts-section">
          <h2 style={{ marginBottom: '20px', color: '#7dfa72ff' }}>
            More Posts Like This
          </h2>

          <div className="similar-posts-scroll">
            {similarPosts.map((post, idx) => {
              const postDate = format(new Date(post.createdAt), 'MMM d, yyyy');
              return (
                <div
                  key={idx}
                  className="similar-post-card"
                  onClick={() => openPost(post)}
                >
                  {post.images?.length > 0 && (
                    <div className="similar-post-image-wrapper">
                      <img
                        src={post.images[0].url}
                        alt={post.images[0].altText}
                        className="similar-post-image"
                      />
                    </div>
                  )}
                  <div className="similar-post-content">
                    <h4 className="similar-post-title">{post.title}</h4>
                    <p className="similar-post-meta">
                      📅 {postDate} • ✍️ {post.author}
                    </p>
                  </div>
                </div>
              );

            })}
          </div>

          {/* Show "Few posts in this category" section if less than 10 */}
          {similarPosts.length < 10 && (
            <div className="few-posts-section" style={{ marginTop: "20px", alignContent: "center", textAlign: "center" }}>
              <p style={{ color: "#ccc", marginBottom: "10px" }}>
                Looks like <strong>{blogData.category}</strong> has only{" "}
                {similarPosts.length} posts.  
                Why not add your voice to this category?
              </p>
              <button
                onClick={isSignedIn ? createPost : () => setIsModalOpen(true)}
                className="hero-btn"
              >
                ✨ Create a Post
              </button>
            </div>
          )}
        </div>
      )}

      
      {/* Interaction Bar */}
      <div className="donation-buttons">
        <button className="dev-btn" onClick={isSignedIn ? () => handleReaction("like") : openModal}>
          <FontAwesomeIcon icon={faThumbsUp} /> {likes} Likes
        </button>
        <button className="dev-btn" onClick={isSignedIn ? () => handleReaction("dislike") : openModal}>
          <FontAwesomeIcon icon={faThumbsDown} /> {dislikes} Dislikes
        </button>
        <button className="dev-btn" onClick={handleShare}>
          <FontAwesomeIcon icon={faShare} /> Share
        </button>
        <button className="dev-btn" onClick={() => setShowComments(!showComments)}>
          <FontAwesomeIcon icon={faComment} /> {showComments ? "Hide" : "Show"} Comments
        </button>
      </div>

      {blogData?.content && (
        <div style={{ margin: '20px 0', textAlign: 'center' }}>
        <div className="donation-buttons" style={{ marginBottom: '20px' }}>
          <button className="dev-btn" onClick={isSignedIn ? () => setShowBlogAnalysis(true) : openModal}> 🧠 Analyze Post </button>
        </div>

        <span style={{ fontWeight: 'bold', marginTop: '20px' }}>Support the writers:</span>
        <div className="donation-buttons">
          <button className="dev-btn" onClick={() => setShowMpesa(true)}>📲 M-PESA</button>
          <button className="dev-btn" onClick={() => setShowPayPal(true)}>💳 PayPal</button>
        </div>
        </div>
      )}
  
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
