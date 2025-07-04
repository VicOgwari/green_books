import React, { useEffect, useState } from 'react';
import DocumentCard from '../DocumentCard';
import VideoCard from '../VideoCard';
import '../Pages/ContributionTracker.css';
import { jwtDecode } from 'jwt-decode';

const ContributionTracker = ({ documents, videos, blogPosts }) => {
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
  const token = localStorage.getItem("token");

    if (token) {
      const decoded = jwtDecode(token);
      setCurrentUserId(decoded.userId);
    }
  }, []);

  function stripTags(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  }

  return (
    <div className="contribution-tracker">
      {/* Published Documents */}
      <div className="section">
        <h3>📄 Published Documents</h3>
        <div className="scroll-container">
          {documents.length ? (
            documents.map((doc, index) => (
              <DocumentCard key={index} document={doc} backgroundColor={doc.backgroundColor} />
            ))
          ) : (
            <p>No documents found.</p>
          )}
        </div>
      </div>

      {/* Published Videos */}
      <div className="section">
        <h3>🎥 Published Videos</h3>
        <div className="scroll-container">
          {videos.length ? (
            videos.map((vid, index) => (
              <VideoCard key={index} video={vid} backgroundColor="#ffe6e6" />
            ))
          ) : (
            <p>No videos found.</p>
          )}
        </div>
      </div>

      {/* Blog Posts */}


      <div className="blog-posts">
        {blogPosts.length ? (
          blogPosts.map((post, index) => (
            <div key={index} className="blog-item-card">
              {post.images?.[0]?.url && (
                <img src={post.images[0].url} alt="Thumbnail" className="blog-thumbnail" />
              )}
              <div className="blog-info">
                <h4>{post.title}</h4>
                <p>{stripTags(post.content).substring(0, 170)}...</p>
                <div className="blog-meta">
                  <span>👁 {post.viewCount || 0}</span>
                  <span>👍 {post.likeCount || 0}</span>
                  <span>👎 {post.dislikeCount || 0}</span>
                  <span>💬 {post.comments?.length || 0}</span>
                </div>
                {currentUserId === post.authorId && (
                  <button
                    className="edit-btn"
                    onClick={() => window.open(`/blogEditor/${post._id}`, "_blank")}
                  >
                    ✏️ Edit
                  </button>
                )}

              </div>
            </div>
          ))
        ) : (
          <p>No blog posts yet..</p>
        )}
      </div>

    </div>
  );
};

export default ContributionTracker;
