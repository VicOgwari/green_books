import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import "./BlogCanvas.css";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../friebaseConfig";
import { ToastContainer, toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImage, faPalette, faSave, faExclamationTriangle } from "@fortawesome/free-solid-svg-icons";
// import Quill from "quill";
// import ImageResize from "quill-image-resize-module-react";

// Quill.register("modules/imageResize", ImageResize);

const BlogCanvas = ({ userId, blogID }) => {
  const [blogId, setBlogId] = useState(blogID || "");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState('');
  const [fontSize, setFontSize] = useState(32);
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [content, setContent] = useState("");
  const [backgroundColor, setBackgroundColor] = useState("#1e1e1e");
  const [isFinalized, setIsFinalized] = useState(false);
  const [adCount, setAdCount] = useState(0);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [colorIndex, setColorIndex] = useState(0);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const MAX_ADS = 4;
  const navigate = useNavigate();
  const quillRef = useRef(null);
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const categories = {
    News: ["Business", "Politics", "Sports", "Crime", "Education", "Not applicable"],
    Literature: ["Short Stories", "Drama", "Poetry", "Non-fiction", "Not applicable"],
    Science: ["Physics", "Biology", "Chemistry", "Not applicable"],
    "Arts & Culture": ["Music", "Painting", "Sculpture", "Not applicable"],
    History: ["Ancient", "Modern", "Wars", "Not applicable"],
  };

  const colors = ["#1e1e1e", "#333333", "#ff5733", "#3498db", "#2ecc71", "#f1c40f", "#9b59b6", "#e74c3c", "#16a085", "#f39c12"];

  useEffect(() => {
    if (category) {
      setSubCategory(""); // Default sub-category selection
    }
  }, [category]);

  useEffect(() => {
    window.scrollTo(0, 0);
  
    // Set author from local storage if available
    const userName = localStorage.getItem("userName");
    if (userName) setAuthor(userName);
  
    // Use blogID from props if available; otherwise, check localStorage
    if (blogID) {
      setBlogId(blogID);  // Editing via prop
      localStorage.setItem("blogId", blogID);  // Keep it persistent
    } else {
      const savedBlogId = localStorage.getItem("blogId");
  
      if (savedBlogId) {
        setBlogId(savedBlogId);  // Editing via saved ID
      } else {
        setBlogId(null);  // Creating a new post
        localStorage.removeItem("blogId");  // Clear any old IDs
      }
    }
  }, [blogID]);
  

  const handleTitleChange = (e) => setTitle(e.target.value);
  const handleCategoryChange = (e) => setCategory(e.target.value);
  const handleSubCategoryChange = (e) => setSubCategory(e.target.value);

  const insertAd = () => {
    if (adCount >= MAX_ADS) {
      toast.error("You can only insert up to 4 ads.");
      return;
    }
    const adHTML = `<div class="ad-container">
      <p> Advertisement </p>
      <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1383978019158618"
     crossorigin="anonymous"></script>
    </div>`;
    setContent((prevContent) => prevContent + adHTML);
    setAdCount((prevCount) => prevCount + 1);
  };

  const cycleBackgroundColor = () => {
    const nextIndex = (colorIndex + 1) % colors.length;
    setColorIndex(nextIndex);
    setBackgroundColor(colors[nextIndex]);
  };

  const imageHandler = async () => {
    const input = document.createElement("input");
    input.setAttribute("type", "file");
    input.setAttribute("accept", "image/*");
    input.click();
  
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
  
      setUploading(true); // Show loading indicator
  
      const storageRef = ref(storage, `blog_images/${file.name}_${Date.now()}`);
      try {
        await uploadBytes(storageRef, file);
        const imageUrl = await getDownloadURL(storageRef);
        setImages((prevImages) => [...prevImages, { url: imageUrl, altText: file.name }]);
        if (quillRef.current) {
          const editor = quillRef.current.getEditor();
          const range = editor.getSelection();
          editor.insertEmbed(range.index, "image", imageUrl);
        }
        // ✅ Ensure `setContent` is defined before updating
        if (typeof setContent === "function") {
          setContent(
            (prevContent) =>
              prevContent +
              `<img src="${imageUrl}" style="width: 500px; max-width: 90%; height: auto; display: block; margin: 10px auto; border-radius: 8px;" />`
          );
          toast.success("Image uploaded successfully!");
        } else {
          console.error("setContent is undefined. Cannot update content.");
        }
      } catch (error) {
        console.error("Error uploading image:", error);
        toast.error("Image upload failed.");
      } finally {
        setUploading(false); // Hide loading indicator
      }
    };
  };
  

  
  const handleSave = async (isFinalizing = false) => {
    if (!category || !subCategory || !title || !content) {
      toast.error("Your post is missing important details.");
      return;
    }
  
    let modifiedContent = content;
  
    if (isFinalizing) {
      modifiedContent = insertAdsIntoContent(content, 4); // Insert ads if finalizing
    }
  
    try {
      const blogData = {
        author,
        authorId: userId,
        title,
        content: modifiedContent,
        backgroundColor,
        category,
        subCategory,
        fontSize,
        finalized: isFinalizing,
        images,
      };
  
      // Ensure the correct URL and method based on blogId
      const url = blogId ? `${TRIGGER}/api/blogs/${blogId}` : `${TRIGGER}/api/blogs`;
      const method = blogId ? "PATCH" : "POST";
  
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blogData),
      });
  
      if (!response.ok) {
        throw new Error(`Failed to save. Status: ${response.status}`);
      }
  
      const data = await response.json();
      console.log("Blog post saved:", data);
  
      // Always update the blogId if a new post is created
      if (!blogId && data.blog && data.blog._id) {
        setBlogId(data.blog._id);
        localStorage.setItem("blogId", data.blog._id); // 🔹 Persist blogId
      }
  
      if (isFinalizing) {
        await finalizePost(data.blog._id);
        toast.success("Post finalized successfully!");
        setTimeout(() => navigate("/"), 2000);
      } else {
        toast.success("Post saved but not finalized!");
      }
    } catch (error) {
      console.error("Error saving blog post:", error);
      toast.error("Failed to save blog post.");
    }
  };
  
  // Separate function to finalize the blog post
  const finalizePost = async (id) => {
    try {
      const response = await fetch(`${TRIGGER}/api/blogs/${id}/finalize`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
  
      if (!response.ok) {
        throw new Error("Finalization failed.");
      }
  
      setIsFinalized(true);
    } catch (error) {
      console.error("Error finalizing blog post:", error);
      toast.error("Failed to finalize blog post.");
    }
  };
  


  const insertAdsIntoContent = (content, maxAds = 4) => {
    if (content.includes("adsbygoogle.js")) return content; // ✅ Prevent duplicate ads

    let paragraphs = content.split("</p>");
    const adHTML = `
        <div class="ad-container">
            <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1383978019158618"
            crossorigin="anonymous"></script>
        </div>
    `;

    let adInserted = 0;
    let step = Math.floor(paragraphs.length / (maxAds + 1));

    for (let i = step; i < paragraphs.length && adInserted < maxAds; i += step) {
        paragraphs.splice(i, 0, adHTML);
        adInserted++;
    }

    return paragraphs.join("</p>");
  };

  
  
  
  return (
    <div className="blog-canvas">
      {showFinalizeModal && (
        <div className="finalize-modal">
          <div className="finalize-modal-content">
            <FontAwesomeIcon icon={faExclamationTriangle} className="warning-icon" />
            <p>Finalizing means your post goes live. Continue?</p>
            <button className="cancel-btn" onClick={() => setShowFinalizeModal(false)}>Cancel</button>
            <button className="finalize-btn" onClick={() => { handleSave(true); setShowFinalizeModal(false); }}>
              Finalize
            </button>
          </div>
        </div>
      )}

      <div className="toolbar">
        <select name="category" value={category} onChange={handleCategoryChange}>
          <option value="">- Select Category -</option>
          {Object.keys(categories).map((cat, index) => (
            <option key={index} value={cat}>{cat}</option>
          ))}
        </select>

        {category && (
          <select name="subCategory" value={subCategory} onChange={handleSubCategoryChange}>
            <option value="">- Select Sub-category -</option>
            {categories[category].map((subCat, index) => (
              <option key={index} value={subCat}>{subCat}</option>
            ))}
          </select>
        )}

        <button className="action-btn" onClick={imageHandler}>
          <FontAwesomeIcon icon={faImage} /> Add Image
        </button>

        {uploading && <p className="uploading-text">Uploading image...</p>}

        {/* <button className="action-btn" onClick={insertAd} disabled={adCount >= MAX_ADS}>
          Insert Ad ({adCount}/{MAX_ADS})
        </button> */}

        <button className="action-btn" onClick={cycleBackgroundColor}>
          <FontAwesomeIcon icon={faPalette} /> Change Background
        </button>

        <button className="action-btn" onClick={() => handleSave()}>
          <FontAwesomeIcon icon={faSave} /> Save
        </button>

        <button
          className="finalize-btn"
          onClick={() => setShowFinalizeModal(true)}
          disabled={isFinalized}
        >
          Finalize
        </button>
      </div>

      <div className="editor-container" style={{ backgroundColor }}>
        <input
          type="text"
          className="blog-title"
          placeholder="Enter blog title..."
          value={title}
          onChange={handleTitleChange}
        />
        <ReactQuill
          ref={quillRef}
          value={content}
          onChange={setContent}
          placeholder="Once upon a time..."
          modules={{
            toolbar: [
              [{ header: [1, 2, 3, false] }],
              ["bold", "italic", "underline", "strike"],
              ["blockquote", "code-block"],
              [{ list: "ordered" }, { list: "bullet" }],
              ["link", "image"],
              ["clean"],
            ],
          }}
        />
      </div>
      <ToastContainer />
    </div>
  );
};

export default BlogCanvas;