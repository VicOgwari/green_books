import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';
import axios from 'axios';
import { format } from 'date-fns';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faComment, faEye, faThumbsDown, faThumbsUp } from '@fortawesome/free-solid-svg-icons';
import { jwtDecode } from "jwt-decode";
import SignIn from './Auth/SignIn';
import LoadingScreen from './Pages/LoadingScreen';
import { requestPermission } from "../src/friebaseConfig";



const Home = ({schools}) => {
  const [blogPosts, setBlogPosts] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [isSignedIn, setSignedIn] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [selectedBookId, setSelectedBookId] = useState(null);
  const bottomRef = useRef(null); 
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const navigate = useNavigate();

  const subCategories = {
    News: ["Business", "Politics", "Sports", "Crime", "Education", "Not applicable"],
    Literature: ["Short Stories", "Drama", "Poetry", "Non-fiction", "Biography", "Not applicable"],
    Science: ["Physics", "Biology", "Chemistry", "Tech", "Not applicable"],
    "Arts & Culture": ["Music", "Painting", "Sculpture", "Art", "Not applicable"],
    History: ["Ancient", "Modern", "Wars", "Not applicable"],
  };

  useEffect(() => {
    const fetchBlogPosts = async () => {
        try {
            const token = localStorage.getItem("token");
            if (token) {
                jwtDecode(token); // Decode token if needed
                setSignedIn(true);
                requestPermission();
            }

            // Fetch latest 15 blog posts
            const response = await axios.get(`${TRIGGER}/api/blogs`);
            setBlogPosts(response.data || []); // Ensure safe data handling
        } catch (error) {
            console.error("Error fetching blog posts:", error);
        } finally {
            setLoading(false);
        }
    };

    fetchBlogPosts();
}, []); // ✅ Runs once on page load


  
    if (loading) return <LoadingScreen />;

  function stripTags(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
}

const createPost = () => {
  localStorage.removeItem("blogId");
  window.open(`/blogEditor`, '_blank');
};

const generateSlug = (title) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // replace non-alphanumeric with dashes
    .replace(/^-+|-+$/g, '');     // remove starting/ending dashes
};

const openPost = (post) => {
  const slug = generateSlug(post.title);
  window.open(`/blog-post/${slug}-${post._id}`, '_blank');
};


const openModal = () => {
  setIsModalOpen(true);
};

const closeModal = () => {
  setIsModalOpen(false);
};

const scrollToBottom = () => {
  bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
};

const handleCategoryFilterChange = (e) => {
  setSelectedCategory(e.target.value);
  setSelectedSubCategory(""); // Reset subcategory when category changes
};

const handleSubCategoryFilterChange = (e) => {
  setSelectedSubCategory(e.target.value);
};

const handleBookClick = (bookId) => {
  setSelectedBookId(selectedBookId === bookId ? null : bookId);
};

const filteredPosts = blogPosts.filter((post) => 
  (!selectedCategory || post.category === selectedCategory) &&
  (!selectedSubCategory || post.subCategory === selectedSubCategory)
).reverse(); 

const displayedPosts = selectedBookId
  ? filteredPosts.filter((post) => post.bookId === selectedBookId)
  : filteredPosts;

return (
  <div className="home-container">

    {isModalOpen && (
        <SignIn closeModal={closeModal}/>
    )}

    {/* Hero Section */}
    <section className="hero">
      <div className="hero-content">
        <h1>📚 Welcome to Green Books</h1>
        <p>Access & contribute open-source university knowledge.</p>
        
        <div className="hero-buttons">
          <button className="hero-btn" onClick={() => navigate("/library")}>📖 Explore Library</button>
          <button className="hero-btn" onClick={() => navigate("/publisher")}>✍️ Become a Publisher</button>
          <button className="hero-btn" onClick={isSignedIn ? createPost : openModal}>✨ Create a Post</button>
        </div>
      </div>
    </section>

  

    {/* Blog Section */}
    <section className="blog-section">
      <h2>📝 Latest Blog Posts</h2>

      {/* Blog Filters */}
      <div className="blog-filters">
        <select value={selectedCategory} onChange={handleCategoryFilterChange}>
          <option value="">All Categories</option>
          <option value="News">News</option>
          <option value="Literature">Literature</option>
          <option value="Arts & Culture">Arts & Culture</option>
          <option value="Science">Science</option>
          <option value="History">History</option>
        </select>

        {selectedCategory && (
          <select value={selectedSubCategory} onChange={handleSubCategoryFilterChange}>
            <option value="">All</option>
            {subCategories[selectedCategory].map((sub, index) => (
              <option key={index} value={sub}>{sub}</option>
            ))}
          </select>
        )}
      </div>


      {selectedBookId && (
        <button className="reset-filter-btn" onClick={() => setSelectedBookId(null)}>
          🔄 Show All Posts
        </button>
      )}

      {/* Blog Grid */}
      <div className="blog-grid">
        {filteredPosts.length > 0 ? (
          filteredPosts.slice(0, 15).map((post, index) => {
            const isTrending = post.viewCount > 100 || post.likeCount > 50;
            const postDate = new Date(post.createdAt).toLocaleDateString();

            return (
              <div key={index} className="blog-card" onClick={() => openPost(post)}>
                {isTrending && <span className="trending-badge">🔥 Trending</span>}

                {/* Book Series Badge */}
                {post.bookId && (
                  <span className="book-series-badge" 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBookClick(post.bookId);
                  }}>
                    📖 {post.bookTitle} - Chapter {post.chapterNumber}
                  </span>
                )}

                <h4 className="blog-title">{post.title}</h4>
                <p className="blog-date">📅 {postDate}</p>

                {post.images?.length > 0 && (
                  <img src={post.images[0].url} alt="Blog Preview" className="blog-image" />
                )}

                <p className="blog-preview">
                  {stripTags(post.content).substring(0, 170)}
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
          <p>No blogs found in this category.</p>
        )}
      </div>


      {/* View All Posts Button */}
      <div className="view-all-container">
        <button className="view-all-btn" onClick={() => navigate("/blogs")}>
          📖 View All Blog Posts
        </button>
      </div>

    
    </section>



  </div>
);

}
export default Home;
