import React, { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import BlogCanvas from './BlogCanvas';
import UserImagesPanel from './UserImagesPanel';
import './BlogEditor.css';

const BlogEditor = ({ userId }) => {
  const { id } = useParams();  
  const [blogId] = useState(id);
  const blogCanvasRef = useRef(null);

  const handleImageSelect = (imageUrl) => {
    if (blogCanvasRef.current) {
      blogCanvasRef.current.insertAtCursor(`<img src="${imageUrl}" class="inserted-image" alt="user uploaded" />`);
    }
  };

  return (
    <div className="blog-editor-container">
    
      {/* Blog Canvas & User Images Panel */}
      <div className={`editor-wrapper with-panel`}>
        <BlogCanvas userId={userId} blogID={blogId} ref={blogCanvasRef} />
        {/* <UserImagesPanel userId={userId} onImageSelect={handleImageSelect} /> */}
      </div>
    </div>
  );
};

export default BlogEditor;