import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const VideoCard = ({ video, backgroundColor }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const [bg, setBg] = useState(backgroundColor);

  const cardStyle = {
    flex: '0 0 auto',
    width: '150px',
    height: '200px',
    marginRight: '0px',
    textAlign: 'center',
    backgroundColor: hovered ? 'rgb(250, 240, 230)' : bg,
    borderRadius: '10px',
    boxShadow: hovered ? '0 8px 16px rgba(0, 0, 0, 0.2)' : '0 4px 8px rgba(0, 0, 0, 0.2)',
    padding: '10px',
    transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease',
  };

  const openVideo = () => {
    window.open(`/video/${video.id}`, '_blank');
  };

  return (
    <div
      className="video"
      style={cardStyle}
      onClick={openVideo}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img
        src={video.thumbnail}
        alt={video.title}
        style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '5px' }}
      />
      <p style={{ marginTop: '8px', fontSize: '14px' }}>{video.title}</p>
      <p
        onClick={() => navigate(`/profile/${video.authorId}`)}
        style={{ cursor: 'pointer', fontSize: '12px', color: 'blue' }}
      >
        {video.authorName}
      </p>
    </div>
  );
};

export default VideoCard;
