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

const Home = ({ schools }) => {
  const [blogPosts, setBlogPosts] = useState([]);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedBookId, setSelectedBookId] = useState(null);

  const bottomRef = useRef(null);
  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const subCategories = {
    News: ["Business", "Politics", "Sports", "Crime", "Education", "Not applicable"],
    Literature: ["Short Stories", "Drama", "Poetry", "Non-fiction", "Biography", "Creative Writing", "Free Writing", "Not applicable"],
    Science: ["Physics", "Biology", "Chemistry", "Tech", "Health Care", "Social Science", "Not applicable"],
    "Arts & Culture": ["Music", "Painting", "Sculpture", "Art", "Not applicable"],
    History: ["Ancient", "Modern", "Wars", "Not applicable"],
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
        const response = await axios.get(`${TRIGGER}/api/blogs`);
        setBlogPosts(response.data || []);
      } catch (error) {
        console.error("Error fetching blog posts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBlogPosts();
  }, []);

  if (loading) return <LoadingScreen />;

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
      {isModalOpen && <SignIn closeModal={() => setIsModalOpen(false)} />}

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1>📚 Welcome to Green Books</h1>
          <p>Access & contribute open-source university knowledge.</p>
          <div className="hero-buttons">
            {/* <button onClick={() => navigate("/library")} className="hero-btn">📖 Explore Library</button> */}
            <button onClick={() => navigate("/publisher")} className="hero-btn">✍️ Become a Publisher</button>
            <button onClick={() => navigate("/studio")} className="hero-btn">🎙️ Create Lectures</button>
            <button onClick={isSignedIn ? createPost : () => setIsModalOpen(true)} className="hero-btn">✨ Create a Post</button>
          </div>
        </div>
      </section>

      {/* Blog Section */}
      <section className="blog-section">
        <h2>📝 Latest Blog Posts</h2>

        {/* Filters */}
        <div className="blog-filters">
          <select value={selectedCategory} onChange={(e) => {
            setSelectedCategory(e.target.value);
            setSelectedSubCategory('');
          }}>
            <option value="">All Categories</option>
            {Object.keys(subCategories).map((cat, idx) => (
              <option key={idx} value={cat}>{cat}</option>
            ))}
          </select>

          {selectedCategory && (
            <select value={selectedSubCategory} onChange={(e) => setSelectedSubCategory(e.target.value)}>
              <option value="">All</option>
              {subCategories[selectedCategory].map((sub, idx) => (
                <option key={idx} value={sub}>{sub}</option>
              ))}
            </select>
          )}
        </div>

        {selectedBookId && (
          <button className="reset-filter-btn" onClick={() => setSelectedBookId(null)}>
            🔄 Show All Posts
          </button>
        )}

        {/* Blog Cards */}
        <div className="blog-grid">
          {displayedPosts.length > 0 ? (
            displayedPosts.slice(0, 15).map((post, idx) => {
              const isTrending = post.viewCount > 100 || post.likeCount > 50;
              const postDate = format(new Date(post.createdAt), 'MMM d, yyyy');

              return (
                <div key={idx} className="blog-card" onClick={() => openPost(post)}>
                  {isTrending && <span className="trending-badge">🔥 Trending</span>}
                  {post.bookId && (
                    <span className="book-series-badge" onClick={(e) => {
                      e.stopPropagation();
                      setSelectedBookId(post.bookId);
                    }}>
                      📖 {post.bookTitle}
                    </span>
                  )}
                  <h4 className="blog-title">{post.title}</h4>
                  <p className="blog-date">📅 {postDate}</p>
                  {post.images?.length > 0 && (
                    <img src={post.images[0].url} alt="Blog" className="blog-image" />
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
            <p className="no-posts-msg">No blog posts found for the selected filter.</p>
          )}
        </div>

        {/* View All Button */}
        <div className="view-all-container">
          <button className="view-all-btn" onClick={() => navigate("/blogs")}>
            📖 View All Blog Posts
          </button>
        </div>
      </section>
    </div>
  );
};

export default Home;
