import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faComment, faEye, faThumbsDown, faThumbsUp } from '@fortawesome/free-solid-svg-icons';
import { jwtDecode } from "jwt-decode";
import { format } from 'date-fns';
import SignIn from './Auth/SignIn';
import LoadingScreen from './Pages/LoadingScreen';
import { requestPermission } from "../src/friebaseConfig";
import AIStudyModal from './AIStudyModal';
import AIStudyViewerModal from './AIStudyViewerModal';

const Home = ({ schools, userId }) => {
  const [blogPosts, setBlogPosts] = useState([]);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [showStudyModal, setShowStudyModal] = useState(false);
  const [visibleCount, setVisibleCount] = useState(6); // Initial count for pagination
  const [aiStudyOpen, setAiStudyOpen] = useState(false);
  const [studyPayload, setStudyPayload] = useState(null);


  const bottomRef = useRef(null);
  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;


  const subCategories = {
    News: [
    "Business",
    "Politics",
    "Sports",
    "Crime",
    "Education",
    "Campus Life",
    "Global Affairs",
    "Not applicable"
  ],
  Literature: [
    "Short Stories",
    "Poetry",
    "Drama",
    "Biography",
    "Memoir",
    "Creative Writing",
    "Fan Fiction",
    "Free Writing",
    "Not applicable"
  ],
  Science: [
    "Physics",
    "Biology",
    "Chemistry",
    "Tech & Innovation",
    "Health & Wellness",
    "Environmental Science",
    "Social Science",
    "AI & Robotics",
    "Not applicable"
  ],
  "Arts & Culture": [
    "Music",
    "Lyrics & Songwriting",
    "Visual Arts",
    "Photography",
    "Film & Screenplay",
    "Fashion",
    "Cultural Commentary",
    "Not applicable"
  ],
  History: [
    "Ancient",
    "Modern",
    "Revolutions",
    "World Wars",
    "African",
    "Historical Fiction",
    "Not applicable"
  ],
  Agriculture: [
    "Crop Science",
    "Agri-Tech & Innovation",
    "Climate-Smart Farming",
    "Sustainable Agriculture",
    "Food Security & Policy",
    "Animal Science",
    "Agri-Business",
    "Personal Farming Stories",
    "Not applicable"
  ],
  Philosophy: [
    "Ethics & Morality",
    "Logic & Reasoning",
    "Existential Thought",
    "African Philosophy",
    "Modern Thinkers",
    "Personal Reflections",
    "Not applicable"
  ],
  Education: [
    "Learning Strategies",
    "Academic Tips",
    "Teaching Experiences",
    "Student Life",
    "Remote Learning",
    "Curriculum Ideas",
    "Not applicable"
  ],
  Media: [
    "Film & TV Reviews",
    "Book Reviews",
    "Game Culture",
    "YouTube & Creators",
    "Digital Culture",
    "Not applicable"
  ],
  Society: [
    "Mental Health",
    "Gender & Identity",
    "Politics & Power",
    "Religion & Spirituality",
    "Justice & Law",
    "Family & Relationships",
    "Campus Conversations",
    "Not applicable"
  ],
  Economy: [
    "Startups & Entrepreneurship",
    "Finance & Investment",
    "Global Trade",
    "Development Economics",
    "Not applicable"
  ]
};


  useEffect(() => {
  const fetchBlogPosts = async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        jwtDecode(token);
        setIsSignedIn(true);
        requestPermission();
      }

      const response = await axios.get(`${TRIGGER}/api/blogs?limit=${10}&skip=${visibleCount * 10}`);
      const { blogs, total } = response.data;

      // Append if it's not the first page
      setBlogPosts((prev) => (visibleCount === 0 ? response.data : [...prev, ...response.data]));
      setVisibleCount(prev => prev + 1); // Or update based on your paging logic

    } catch (error) {
      console.error("Error fetching blog posts:", error);
    } finally {
      setLoading(false);
    }
  };
  

  fetchBlogPosts();
}, []);

  // if (loading) return <LoadingScreen />;

  const stripTags = (html) => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  };

  const createPost = () => {
    localStorage.removeItem("blogId");
    window.open(`/blogEditor`, '_blank');
  };

  const generateSlug = (title) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const openPost = (post) => {
    const slug = generateSlug(post.title);
    window.open(`/blog-post/${slug}-${post._id}`, '_blank');
  };

  const filteredPosts = blogPosts.filter((post) =>
    (!selectedCategory || post.category === selectedCategory) &&
    (!selectedSubCategory || post.subCategory === selectedSubCategory)
  ).reverse();

  const displayedPosts = selectedBookId
    ? filteredPosts.filter((post) => post.bookId === selectedBookId)
    : filteredPosts;

  function stripTagsWithSpacing(html) {
    return html
      .replace(/<\/(p|div|h[1-6]|br)>/gi, ' ')  // replace block endings with space
      .replace(/<[^>]*>/g, '')                 // remove all tags
      .replace(/\s+/g, ' ')                    // collapse multiple spaces
      .trim();
  }




  return (
    <div className="home-container">
      <AIStudyModal userId={userId} isOpen={showStudyModal} 
      onClose={() => setShowStudyModal(false)} onSubmit={() => {
        alert('Study session started.');
      }} />

      {/* <AIStudyViewerModal
        isOpen={aiStudyOpen}
        onClose={() => setAiStudyOpen(false)}
        parsedText={studyPayload?.parsedText}
        studySettings={studyPayload?.studySettings}
        onUseFeedback={handleUseFeedback}
      /> */}


      
      {isModalOpen && <SignIn closeModal={() => setIsModalOpen(false)} />}
      
      {/* Hero Section */}

      <section className="hero">
        <div className="hero-content">
          <h1>📚 Welcome to Green Books</h1>
          <p>Access & contribute open-source university knowledge.</p>
          <div className="hero-buttons">
            <button onClick={() => navigate("/studio")} className="hero-btn">🎙️ Create lectures</button>
            <button onClick={isSignedIn ? createPost : () => setIsModalOpen(true)} className="hero-btn">✨ Create a Post</button>
            <button onClick={isSignedIn ? () => setShowStudyModal(true) : () => setIsModalOpen(true)} className="hero-btn">🤖 Study with AI</button>
          </div>
          <div className="hero-buttons" style={{marginTop: '15px'}}>
            <button onClick={() => navigate("/library")} className="hero-btn">📖 Explore Library</button>
            <button onClick={() => navigate("/publisher")} className="hero-btn">✍️ Become a Publisher</button>
          </div>
          

        </div>
      </section>



      {/* Blog Section */}
      {
        loading ? (
          // <div className="blog-loading-spinner">
          //   <p className="please-wait">Please wait<span className="dots"></span></p>
          // </div>
          <LoadingScreen />
        ) : (
          <section className="blog-section">
            <h2>Available Posts</h2>

            {/* Filters */}
            <div className="blog-filters">
              <div className="category-chips">
                <span
                  className={`chip ${selectedCategory === '' ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory('');
                    setSelectedSubCategory('');
                  }}
                >
                  All
                </span>

                {Object.keys(subCategories).map((cat, idx) => (
                  <span
                    key={idx}
                    className={`chip ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedSubCategory('');
                    }}
                  >
                    {cat}
                  </span>
                ))}
              </div>


              <div>
                {selectedCategory && (
                  <select value={selectedSubCategory} onChange={(e) => setSelectedSubCategory(e.target.value)}>
                    <option value="">All</option>
                    {subCategories[selectedCategory].map((sub, idx) => (
                      <option key={idx} value={sub}>{sub}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {selectedBookId && (
              <button className="reset-filter-btn" onClick={() => setSelectedBookId(null)}>
                🔄 Show All Posts
              </button>
            )}

            {/* Blog Cards */}
            <div className="blog-grid">
              {displayedPosts.length > 0 ? (
                displayedPosts.slice(0, visibleCount).map((post, idx) => {
                  const isTrending = post.viewCount > 100 || post.likeCount > 50;
                  const postDate = format(new Date(post.createdAt), 'MMM d, yyyy');

                  return (
                    <div key={idx} className="blog-card" onClick={() => openPost(post)}>
                      {isTrending && <span className="trending-badge">🔥 Trending</span>}

                      {post.bookId && (
                        <span
                          className="book-series-badge"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBookId(post.bookId);
                          }}
                        >
                          📖 {post.bookTitle}
                        </span>
                      )}

                      <h4 className="blog-title">{post.title}</h4>
                      <p className="blog-date">📅 {postDate}</p>

                      {post.images?.length > 0 && (
                        <img
                          src={post.images[0].url}
                          alt="Blog"
                          className="blog-image"
                          loading="lazy"
                        />
                      )}

                      <p className="blog-preview">
                        {stripTagsWithSpacing(post.content).substring(0, 170)}...
                      </p>

                      <div className="blog-meta">
                        <span>✍️ {post.author}</span>
                        <div className="blog-stats">
                          <span><FontAwesomeIcon icon={faEye} /> {post.viewCount || 0}</span>
                          <span><FontAwesomeIcon icon={faThumbsUp} /> {post.likeCount || 0}</span>
                          <span><FontAwesomeIcon icon={faThumbsDown} /> {post.dislikeCount || 0}</span>
                          <span><FontAwesomeIcon icon={faComment} /> {post.comments?.length || 0}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="no-posts-container">
                  <p className="no-posts-msg">No blog posts found. Be the first to share your thoughts!</p>
                  <button 
                    className="create-post-btn" 
                    onClick={isSignedIn ? createPost : () => setIsModalOpen(true)}
                  >
                    ✍️ Write Your First Blog
                  </button>
                </div>
              )}
            </div>

            {/* Load More Button */}
            {displayedPosts.length > visibleCount && (
              <div className="view-all-container" style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                <button className="view-all-btn" onClick={() => setVisibleCount(prev => prev + 10)}>
                  ➕ Load More Posts
                </button>

                <button style={{marginLeft: '10px'}} className="view-all-btn" onClick={() => navigate("/blogs")}>
                  📖 View All Blog Posts
                </button>
              </div>
              
            )}


            
          </section>
        )
      }
      
    </div>
  );
};

export default Home;
