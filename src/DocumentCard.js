import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCommentDots, faDownload, faEye, faPlay } from '@fortawesome/free-solid-svg-icons';

const DocumentCard = ({ document, backgroundColor }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const [bg, setBg] = useState(backgroundColor);
  
  const isVideo = document.type === 'video'; // Detect video type

  // Default Placeholder Image (Replace with your actual placeholder)
  const defaultCoverArt = "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/document.PNG?alt=media&token=6e36568e-aabf-425d-99ba-a1435be9139f";

  // Use document coverArt or fallback to default
  const coverImage = document.coverArt && document.coverArt.trim() !== "" 
    ? document.coverArt 
    : defaultCoverArt;

  /** 📌 Card Styles **/
  const cardStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '260px',
    background: hovered 
      ? `linear-gradient(135deg, ${bg}, ${isVideo ? '#2a2a40' : '#d3e0f3'})`
      : `linear-gradient(135deg, ${bg}, ${isVideo ? '#1e1e30' : '#f7f9fc'})`,
    borderRadius: '12px',
    boxShadow: hovered 
      ? `0 8px 20px rgba(0, 0, 0, ${isVideo ? '0.4' : '0.2'})`
      : `0 4px 10px rgba(0, 0, 0, ${isVideo ? '0.3' : '0.1'})`,
    padding: '15px',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease',
    transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
    cursor: 'pointer',
    position: 'relative', // For play icon overlay on videos
  };

  /** 📌 Image Styles **/
  const imageStyle = {
    width: '100%',
    height: '150px',
    borderRadius: '10px',
    objectFit: 'cover',
    display: isVideo ? (hovered ? 'none' : 'block') : 'block', // Hide image on hover if video
  };

  /** 📌 Video Styles **/
  const videoStyle = {
    width: '100%',
    height: '150px',
    borderRadius: '10px',
    objectFit: 'cover',
    display: hovered ? 'block' : 'none', // Show video only when hovered
  };

  /** 📌 Play Icon Overlay **/
  const playIconStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    fontSize: '40px',
    color: hovered ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.7)',
    transition: 'color 0.3s ease-in-out',
    pointerEvents: 'none', // Prevent interference with clicks
  };

  /** 📌 Text Styles **/
  const infoStyle = {
    width: '100%',
    textAlign: 'center',
    marginTop: '10px',
  };

  const titleStyle = {
    fontSize: '14px',
    fontWeight: 'bold',
    margin: 0,
    color: isVideo ? '#f0f0f0' : '#333',
    textTransform: 'uppercase',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  };

  const publisherTextStyle = {
    fontSize: '12px',
    color: isVideo ? '#aaa' : '#555',
    marginTop: '5px',
  };

  const publisherStyle = {
    color: '#007BFF',
    fontWeight: 'bold',
    cursor: 'pointer',
  };

  /** 📌 Stats Bar **/
  const statsBarStyle = {
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
    borderRadius: '8px',
    padding: '8px',
    marginTop: '10px',
    background: hovered 
      ? `linear-gradient(135deg, ${bg}, ${isVideo ? '#2a2a50' : '#d3e0f3'})`
      : `#0a0a0a`,
    transition: 'background 0.3s ease',
  };

  const statItemStyle = {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    fontSize: '12px',
    color: '#fff',
  };

  const iconStyle = {
    fontSize: '16px',
    marginRight: '5px',
  };

  const formatTitle = (title) => {
    return title ? title.replace(/\.[^/.]+$/, '') : '';
  };

  const generateSlug = (title) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const openDocument = (e) => {
    e.stopPropagation(); // Prevent parent click event from triggering
  
    const fileUrl = document.title.toLowerCase(); // Convert to lowercase for case-insensitive check
    const slug = generateSlug(document.title);
    navigate(`/document/${slug}-${document._id}`);
    // if (document.type === "video" || fileUrl.endsWith(".pdf")) {
    //   // ✅ Open if it's a video or a PDF document
    // } 
    // else if (
    //   fileUrl.endsWith(".doc") ||
    //   fileUrl.endsWith(".docx") ||
    //   fileUrl.endsWith(".ppt") ||
    //   fileUrl.endsWith(".pptx") ||
    //   fileUrl.endsWith(".xls") ||
    //   fileUrl.endsWith(".xlsx")
    // ) {
    //   // ⚠️ Show message for Office documents
    //   alert("📌 This document format is not supported yet. We're working on adding support for Office files. Check back later!");
    // } else {
    //   // ❌ Fallback message for unsupported file types
    //   alert("⚠️ Unable to open this document type.");
    // }
  };

  return (
    <div style={cardStyle} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onClick={openDocument}>
      
      {/* Image or Video Preview */}
      {isVideo ? (
        <>
          {/* Video thumbnail when not hovered */}
          <img src={coverImage} alt="Video Thumbnail" style={imageStyle} />
          {/* Video player on hover */}
          <video style={videoStyle} src={document.fileUrl} muted loop autoPlay />
          {/* Play Icon Overlay */}
          {!hovered && <FontAwesomeIcon icon={faPlay} style={playIconStyle} />}
        </>
      ) : (
        <img src={coverImage} alt="Document Cover" style={imageStyle} />
      )}

      {/* Info Section */}
      <div style={infoStyle}>
        <p style={titleStyle}>{formatTitle(document.title)}</p>
        <p style={publisherTextStyle}>
          Published by: 
          <span style={publisherStyle} onClick={(e) => {
            e.stopPropagation();
            if (document.publisherId) navigate(`/profile/${document.publisherId}`);
          }}>
            {' '}{document.publisher || 'Unknown Publisher'}
          </span>
        </p>
      </div>

      {/* Stats Section */}
      <div style={statsBarStyle}>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faEye} style={iconStyle} />
          <span>{document.viewsCount || 0}</span>
        </div>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faDownload} style={iconStyle} />
          <span>{document.downloadsCount || 0}</span>
        </div>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faCommentDots} style={iconStyle} />
          <span>{document.commentsCount || 0}</span>
        </div>
      </div>
    </div>
  );
};

export default DocumentCard;
