import React from 'react';
import { useParams } from 'react-router-dom';
import { useRef, useState } from 'react';
import BlogCanvas from './BlogCanvas';
import UserImagesPanel from './UserImagesPanel';

const BlogEditor = ({ userId }) => {
  const { id } = useParams();  
  const [blogId] = useState(id);
  const blogCanvasRef = useRef(null);

  const handleImageSelect = (imageUrl) => {
    // Use insertAtCursor from BlogCanvas
    if (blogCanvasRef.current) {
      blogCanvasRef.current.insertAtCursor(`<img src="${imageUrl}" class="inserted-image" alt="user uploaded" />`);
    }
  };

  return (
    <div className="blog-editor-container">
      <BlogCanvas userId={userId} blogID={blogId} ref={blogCanvasRef} />
      <UserImagesPanel userId={userId} onImageSelect={handleImageSelect} />
    </div>
  );
};

export default BlogEditor;
