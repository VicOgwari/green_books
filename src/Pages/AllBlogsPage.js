import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./AllBlogsPage.css";

const AllBlogsPage = () => {
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [page, setPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const postsPerPage = 12; // Number of posts per page
  const navigate = useNavigate();


  useEffect(() => {
      const fetchAllBlogPosts = async () => {
          try {
            const response = await axios.get(`${TRIGGER}/api/blogs`);
            setAllPosts(response.data || []); // Ensure safe data handling
            setLoading(false);
              setTotalPosts(response.data.totalPosts);
              setLoading(false);
          } catch (error) {
              console.error("Error fetching all blog posts:", error);
          }
      };

      fetchAllBlogPosts();
  }, [page]); // ✅ Re-fetch when page changes


  const filteredPosts = selectedCategory
    ? allPosts.filter((post) => post.category === selectedCategory)
    : allPosts;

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

  return (
    <div className="all-blogs-container">
      <h2>📚 Discover the Most Popular Blog Posts</h2>

      {/* Category Filter */}
      <div className="blog-filters">
        <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
          <option value="">All Categories</option>
          <option value="News">News</option>
          <option value="Literature">Literature</option>
          <option value="Arts & Culture">Arts & Culture</option>
          <option value="Science">Science</option>
          <option value="History">History</option>
        </select>
      </div>

      {/* Blog List */}
      <div className="blog-grid">
        {loading ? (
          <p>Loading...</p>
        ) : filteredPosts.length > 0 ? (
          filteredPosts.map((post, index) => (
            <div key={index} className="blog-card" onClick={() => openPost(post)}>
              <img src={post.images?.[0]?.url || "/default-placeholder.jpg"} alt="Blog Cover" />
              <h4>{post.title}</h4>
              <p>📅 {new Date(post.createdAt).toLocaleDateString()}</p>
              <p>👁 {post.viewCount} | ❤️ {post.likeCount} | 💬 {post.commentCount}</p>
            </div>
          ))
        ) : (
          <p>No blogs found.</p>
        )}
      </div>

      {/* Pagination */}
      <div className="pagination">
        <button onClick={() => setPage(page - 1)} disabled={page === 1}>
          ⬅️ Previous
        </button>
        <span>Page {page}</span>
        <button onClick={() => setPage(page + 1)} disabled={page * postsPerPage >= totalPosts}>
          Next ➡️
        </button>
      </div>
    </div>
  );
};

export default AllBlogsPage;
