import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./AllBlogsPage.css";

const AllBlogsPage = () => {
  const [posts, setPosts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const navigate = useNavigate();
  const postsPerPage = 12;

  useEffect(() => {
    const fetchPaginatedBlogs = async () => {
      setLoading(true);
      try {
        const response = await axios.get(
          `${TRIGGER}/api/blogs-paginated?page=${page}&limit=${postsPerPage}`
        );
        setPosts(response.data.blogs || []);
        setTotalPages(response.data.totalPages || 1);
      } catch (err) {
        console.error("Failed to fetch blogs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPaginatedBlogs();
  }, [page]);

  const generateSlug = (title) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  const openPost = (post) => {
    const slug = generateSlug(post.title);
    window.open(`/blog-post/${slug}-${post._id}`, "_blank");
  };

  const filteredPosts = selectedCategory
    ? posts.filter((post) => post.category === selectedCategory)
    : posts;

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
              <p>👁 {post.viewCount || 0} | ❤️ {post.likeCount || 0} | 💬 {post.commentCount || 0}</p>
            </div>
          ))
        ) : (
          <p>No blogs found for this category.</p>
        )}
      </div>

      {/* Pagination */}
      <div className="pagination">
        <button onClick={() => setPage(page - 1)} disabled={page === 1}>
          ⬅️ Previous
        </button>
        <span>Page {page} of {totalPages}</span>
        <button onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
          Next ➡️
        </button>
      </div>
    </div>
  );
};

export default AllBlogsPage;
