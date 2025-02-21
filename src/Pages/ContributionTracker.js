import React from 'react';
import DocumentCard from '../DocumentCard';
import VideoCard from '../VideoCard';
import '../Pages/ContributionTracker.css';

const ContributionTracker = ({ documents, videos, blogPosts }) => {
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
      <div className="section">
        <h3>📝 Blog Posts</h3>
        <div className="blog-posts">
          {blogPosts.length ? (
            blogPosts.map((post, index) => (
              <div key={index} className="blog-item">
                <h4>{post.title}</h4>
                <p>{stripTags(post.content).substring(0, 170)}...</p>
              </div>
            ))
          ) : (
            <p>No blog posts yet..</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContributionTracker;
