import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const SchoolItem = ({ label, imageSrc, bookCount, userCount }) => {
  const [isHovered, setHovered] = useState(false);
  const navigate = useNavigate();

  const handleMouseEnter = () => setHovered(true);
  const handleMouseExit = () => setHovered(false);

  const handleSelect = () => {
    navigate(`/departmentShelf/${label}`); // Navigate to DepartmentShelf with school name
  };

  // Shared box style
  const boxStyle = {
    borderRadius: "12px",
    position: "relative",
    overflow: "hidden",
    background: "#fdf5e6", // Soft cream background
    border: "1px solid #ddd", // Subtle border
    boxShadow: isHovered
      ? "0px 8px 12px rgba(0, 0, 0, 0.2)" // Elevated shadow on hover
      : "0px 4px 8px rgba(0, 0, 0, 0.1)", // Subtle shadow normally
    width: "100%",
    maxWidth: "310px",
    height: "285px",
    margin: "10px auto",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
    transition: "transform 0.3s ease, box-shadow 0.3s ease",
    cursor: "pointer",
    transform: isHovered ? "scale(1.05)" : "scale(1)",
  };

  const imageStyle = {
    width: "100%",
    height: "60%",
    objectFit: "cover",
    borderTopLeftRadius: "12px",
    borderTopRightRadius: "12px",
  };

  const textContainerStyle = {
    padding: "10px",
    textAlign: "center",
    width: "100%",
  };

  const labelStyle = {
    fontSize: "1.2rem",
    fontWeight: "bold",
    color: "#333",
    margin: "5px 0",
    overflow: "hidden",    
    textAlign: "center",
    display: "-webkit-box",
    WebkitLineClamp: 1,    
    WebkitBoxOrient: "vertical",
  };

  const statsContainerStyle = {
    display: "flex",
    justifyContent: "space-around",
    alignItems: "center",
    width: "100%",
    padding: "10px 0",
    borderTop: "1px solid #ddd",
    backgroundColor: "#f7f7f7", // Light background for stats
    borderBottomLeftRadius: "12px",
    borderBottomRightRadius: "12px",
  };

  const statStyle = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  };

  const statLabelStyle = {
    fontSize: "0.9rem",
    color: "#555",
  };

  const statValueStyle = {
    fontSize: "1rem",
    fontWeight: "bold",
    color: "#222",
  };

  return (
    <div
      style={boxStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseExit}
      onClick={handleSelect}
    >
      <img src={imageSrc} alt={label} style={imageStyle} />
      <div style={textContainerStyle}>
        <div style={labelStyle}>{label}</div>
      </div>
      <div style={statsContainerStyle}>
        <div style={statStyle}>
          <span style={statValueStyle}>{userCount}</span>
          <span style={statLabelStyle}>Users</span>
        </div>
        <div style={statStyle}>
          <span style={statValueStyle}>{bookCount}</span>
          <span style={statLabelStyle}>Documents</span>
        </div>
      </div>
    </div>
  );
};

export default SchoolItem;
