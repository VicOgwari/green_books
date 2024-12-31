import React, { useState, useRef, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from '../friebaseConfig';
import './BlogCanvas.css';
import { ToastContainer, toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faImage, faLink, faPalette, faSave, faUpload } from '@fortawesome/free-solid-svg-icons';

const BlogCanvas = ({ userId, blogID }) => {
  const [blogId, setBlogId] = useState(blogID || '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [author, setAuthor] = useState('');
  const [images, setImages] = useState([]);
  const [content, setContent] = useState('');
  const [fontSize, setFontSize] = useState(32);
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [isUnsaved, setIsUnsaved] = useState(false);
  const [isFinalized, setIsFinalized] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const editorRef = useRef(null);
  const colorIndexRef = useRef(0); // Persistent color index
  const fileInputRef = useRef(null); 

  const colors = ['#f0f8ff', '#f5f5dc', '#ffe4e1', '#e6e6fa', '#f0fff0'];
  let colorIndex = 0;

  useEffect(() => {
    window.scrollTo(0, 0);
    const userName = localStorage.getItem('userName');
    if (userName) setAuthor(userName);
    if (blogID) setBlogId(blogID);
  }, [blogID]);

  useEffect(() => {
    const fetchBlogPost = async () => {
      try {
        const response = await fetch(`http://localhost:3500/api/blogs/${blogId}`);
        if (response.ok) {
          const blogData = await response.json();
          setTitle(blogData.title);
          setContent(blogData.content);
          setFontSize(blogData.fontSize || 32);
          setBackgroundColor(blogData.backgroundColor || '#ffffff');
          setImages(blogData.images || []);
        }
      } catch (error) {
        console.error("Error fetching blog post:", error);
      }
    };

    if (blogId) fetchBlogPost();
  }, [blogId]);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = content;
  }, [content]);

  const handleTitleChange = (e) => {
    setTitle(e.target.value);
    setHasUnsavedChanges(true);
    setIsUnsaved(true);
  };

  const handleCategoryChange = (e) => {
    setCategory(e.target.value);
    setHasUnsavedChanges(true);
    setIsUnsaved(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.execCommand('insertHTML', false, '<p><br/></p>');
      setHasUnsavedChanges(true);
      setIsUnsaved(true);
    }
  };

  const insertAtCursor = (html) => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand('insertHTML', false, html);
      setHasUnsavedChanges(true);
      setIsUnsaved(true);
    }
  };

   const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const placeholderId = `placeholder-${Date.now()}`;
      insertAtCursor(`<img id="${placeholderId}" src="path/to/spinner.gif" class="inserted-image" alt="Uploading image..."/>`);

      const storageRef = ref(storage, `blog_images/${file.name}_${Date.now()}`);
      try {
        await uploadBytes(storageRef, file);
        const imageUrl = await getDownloadURL(storageRef);

        setImages((prevImages) => [
          ...prevImages,
          { url: imageUrl, altText: file.name },
        ]);

        const placeholderImage = document.getElementById(placeholderId);
        if (placeholderImage) {
          placeholderImage.src = imageUrl;
          placeholderImage.alt = "Blog image";
        }
      } catch (error) {
        console.error("Error uploading image:", error);
      }
    }
  };

  const cycleBackgroundColor = () => {
    colorIndexRef.current = (colorIndexRef.current + 1) % colors.length;
    setBackgroundColor(colors[colorIndexRef.current]);
    setHasUnsavedChanges(true);
  };

  const handleSave = async (isFinalizing = false) => {
    if (!category || !title || !editorRef.current.innerHTML) {
      toast.error("Your post is missing important details.");
      return;
    }
    try {
      const blogData = {
        author,
        authorId: userId,
        title,
        content: editorRef.current.innerHTML,
        fontSize,
        backgroundColor,
        images,
        finalized: isFinalizing,
        category: category,
      };

      const payloadSize = new Blob([JSON.stringify(blogData)]).size; // Size in bytes

      console.log(`Payload size: ${payloadSize} bytes`);

      const url = blogId
        ? `http://localhost:3500/api/blogs/${blogId}`
        : 'http://localhost:3500/api/blogs';

      const finalUrl = isFinalizing ? `${url}/finalize` : url;
      const method = blogId ? 'PATCH' : 'POST';

      const response = await fetch(finalUrl, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blogData),
      });

      const data = await response.json();
      if (!blogId && data.blog._id) setBlogId(data.blog._id);

      setHasUnsavedChanges(false);
      setIsUnsaved(false);
      if (isFinalizing) {
        setIsFinalized(true);
        toast.success("Post finalized but not published!");
      } else {
        toast.success("Post saved but not finalized!");
      }
    } catch (error) {
      console.error("Error saving blog post:", error);
    }
  };

  const handlePublish = async () => {
    if (!isFinalized) {
      toast.error("Please finalize the blog before publishing.");
      return;
    }
    if (!category) {
      toast.error("Select a category for your post.");
      return;
    }
    try {
      const response = await fetch(`http://localhost:3500/api/blogs/${blogId}/publish`, {
        method: 'PATCH',
      });

      if (response.ok) {
        setIsPublished(true);
        toast.success("Blog has been published.");
      } else {
        throw new Error('Failed to publish blog.');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const isSaveDisabled = !hasUnsavedChanges;
  const isFinalizeDisabled = isSaveDisabled || isFinalized;
  const isPublishDisabled = !isFinalized || isPublished;

  return (
    <div className="blog-canvas" onKeyDown={handleKeyDown}>
      <div className="toolbar">

      <select name="category" value={category} onChange={handleCategoryChange}>
        <option value="">-select category-</option>
        <option value="News">News</option>
        <option value="Literature">Literature</option>
        <option value="Arts & Culture">Arts & Culture</option>
        <option value="Science">Science</option>
        <option value="History">History</option>
      </select>

        <button className="action-btn" onClick={() => fileInputRef.current.click()}>
          <FontAwesomeIcon icon={faImage} /> Add Image
        </button>
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={handleImageUpload}
        />
        <button className="action-btn" onClick={cycleBackgroundColor}>
          <FontAwesomeIcon icon={faPalette} /> Cycle Background
        </button>
        <button className={isSaveDisabled ? 'disabled-btn' : 'action-btn'} onClick={() => handleSave()} disabled={isSaveDisabled}>
          <FontAwesomeIcon icon={faSave} /> Save
        </button>
        <button className={isFinalizeDisabled ? 'disabled-btn' : 'action-btn'} onClick={() => handleSave(true)} disabled={isFinalizeDisabled}>
          Finalize
        </button>
        <button className={isPublishDisabled ? 'disabled-btn' : 'action-btn'} onClick={handlePublish} disabled={isPublishDisabled}>
          Publish
        </button>
      </div>
      <div className="editor-container" style={{ backgroundColor }}>
        <input
          type="text"
          className="blog-title"
          style={{ fontSize: `${fontSize}px` }}
          placeholder="Enter blog title"
          value={title}
          onChange={handleTitleChange}
        />
        <div
          ref={editorRef}
          className="blog-content"
          contentEditable
          placeholder="Start writing your blog..."
          onInput={() => setHasUnsavedChanges(true)}
          suppressContentEditableWarning
        ></div>
      </div>
      <ToastContainer/>
    </div>
  );
};

export default BlogCanvas;
