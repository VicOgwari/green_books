// // import React, { useState } from 'react';
// // import { useNavigate } from 'react-router-dom';
// // import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
// // import { faCommentDots, faDownload, faEye } from '@fortawesome/free-solid-svg-icons';

// // const DocumentCard = ({ document, backgroundColor }) => {
// //   const navigate = useNavigate();
// //   const [hovered, setHovered] = useState(false);
// //   const [bg, setBg] = useState(backgroundColor);

// //   const containerStyle = {
// //     display: 'flex',
// //     flexDirection: 'column',
// //     alignItems: 'center',
// //     width: '300px',
// //     borderRadius: '12px',
// //     transition: 'transform 0.3s ease, box-shadow 0.3s ease',
// //     boxShadow: hovered
// //       ? '0 8px 20px rgba(0, 0, 0, 0.2)'
// //       : '0 4px 10px rgba(0, 0, 0, 0.1)',
// //     transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
// //     cursor: 'pointer',
// //     background: hovered
// //       ? `linear-gradient(135deg, ${bg}, #d3e0f3)`
// //       : `linear-gradient(135deg, ${bg}, #f7f9fc)`,
// //     padding: '15px',
// //     marginBottom: '20px',
// //   };

// //   const cardStyle = {
// //     display: 'flex',
// //     justifyContent: 'space-between',
// //     alignItems: 'center',
// //     width: '100%',
// //     height: '120px',
// //   };

// //   const imageStyle = {
// //     width: '100px',
// //     height: '100px',
// //     borderRadius: '8px',
// //     objectFit: 'cover',
// //   };

// //   const infoStyle = {
// //     flex: 1,
// //     marginLeft: '10px',
// //     textAlign: 'left',
// //   };

// //   const titleStyle = {
// //     fontSize: '14px',
// //     fontWeight: 'bold',
// //     margin: 0,
// //     color: '#333',
// //     textTransform: 'uppercase',
// //     overflow: 'hidden',
// //     textOverflow: 'ellipsis',
// //     display: '-webkit-box',
// //     WebkitLineClamp: 3,
// //     WebkitBoxOrient: 'vertical',
// //     lineHeight: '1.2em',
// //     maxHeight: '3.6em',
// //   };

// //   const publisherStyle = {
// //     fontSize: '12px',
// //     color: '#007BFF',
// //     cursor: 'pointer',
// //     marginTop: 'auto',
// //   };

// //   const statsBarStyle = {
// //     display: 'flex',
// //     justifyContent: 'space-between',
// //     alignItems: 'center',
// //     borderRadius: '8px',
// //     padding: '10px',
// //     width: '100%',
// //     height: '25px',
// //     marginTop: '10px',
// //     background: '#0a0a0a',
// //   };

// //   const statItemStyle = {
// //     textAlign: 'center',
// //     fontSize: '12px',
// //     color: '#fff',
// //     display: 'flex',
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //   };

// //   const iconStyle = {
// //     fontSize: '18px',
// //     color: '#fff',
// //     marginRight: '5px',
// //   };

// //   const formatTitle = (title) => {
// //     if (!title) return '';
// //     return title.replace(/\.[^/.]+$/, '');
// //   };

// //   const openDocument = () => {
// //     navigate(`/document/${document._id}`);
// //   };

// //   return (
// //     <div
// //       style={containerStyle}
// //       onMouseEnter={() => setHovered(true)}
// //       onMouseLeave={() => setHovered(false)}
// //       onClick={openDocument}
// //     >
// //       <div style={cardStyle}>
// //         <img src={document.coverArt} alt="Document Cover" style={imageStyle} />
// //         <div style={infoStyle}>
// //           <p style={titleStyle}>{formatTitle(document.title)}</p>
// //           <p
// //             style={publisherStyle}
// //             onClick={(e) => {
// //               e.stopPropagation();
// //               if (document.publisherId) navigate(`/profile/${document.publisherId}`);
// //             }}
// //           >
// //             {document.publisher || 'Unknown Publisher'}
// //           </p>
// //         </div>
// //       </div>

// //       <div style={statsBarStyle}>
// //         <div style={statItemStyle}>
// //           <FontAwesomeIcon icon={faEye} style={iconStyle} />
// //           <h3>{document.viewCount || 0}</h3>
// //         </div>
// //         <div style={statItemStyle}>
// //           <FontAwesomeIcon icon={faDownload} style={iconStyle} />
// //           <h3>{document.downloadsCount || 0}</h3>
// //         </div>
// //         <div style={statItemStyle}>
// //           <FontAwesomeIcon icon={faCommentDots} style={iconStyle} />
// //           <h3>{document.commentsCount || 0}</h3>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // export default DocumentCard;

// import React, { useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
// import { faCommentDots, faDownload, faEye } from '@fortawesome/free-solid-svg-icons';

// const DocumentCard = ({ document, backgroundColor }) => {
//   const navigate = useNavigate();
//   const [hovered, setHovered] = useState(false);
//   const [bg, setBg] = useState(backgroundColor);

//   const cardStyle = {
//     display: 'flex',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     width: '280px',
//     height: '120px',
//     background: hovered
//       ? `linear-gradient(135deg, ${bg}, #d3e0f3)`
//       : `linear-gradient(135deg, ${bg}, #f7f9fc)`,
//     borderRadius: '12px',
//     boxShadow: hovered
//       ? '0 8px 20px rgba(0, 0, 0, 0.2)'
//       : '0 4px 10px rgba(0, 0, 0, 0.1)',
//     padding: '15px',
//     transition: 'transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease',
//     transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
//     cursor: 'pointer',
//   };

//   const imageStyle = {
//     width: '100px',
//     height: '100px',
//     borderRadius: '8px',
//     objectFit: 'cover',
//   };

//   const infoStyle = {
//     flex: 1,
//     marginLeft: '10px',
//     textAlign: 'left',
//   };

//   const titleStyle = {
//     fontSize: '14px',
//     fontWeight: 'bold',
//     margin: 0,
//     color: '#333',
//     textTransform: 'uppercase', // Convert to uppercase
//     overflow: 'hidden',
//     textOverflow: 'ellipsis',
//     display: '-webkit-box',
//     WebkitLineClamp: 4, 
//     WebkitBoxOrient: 'vertical',
//     lineHeight: '1.2em',
//     maxHeight: '3.6em',
//   };

//   const publisherStyle = {
//     fontSize: '12px',
//     color: '#007BFF',
//     cursor: 'pointer',
//     marginTop: 'auto',
//   };

//   const statsBarStyle = {
//     display: 'flex',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     background: '#0a0a0a',
//     borderRadius: '8px',
//     padding: '10px',
//     width: '280px',
//     height: '25px',
//     marginTop: '10px',
//     };

//   const statItemStyle = {
//     textAlign: 'center',
//     fontSize: '12px',
//     color: '#555',
//     display: 'flex',
//     flexDirection: 'row',
//     alignItems: 'center',
//   };

 

//   const iconStyle = {
//     fontSize: '18px',
//     color: '#555',
//     marginRight: '5px'
//   };

//   const formatTitle = (title) => {
//     if (!title) return '';
//     return title.replace(/\.[^/.]+$/, ''); 
//   };

//   const openDocument = () => {
//     navigate(`/document/${document._id}`)
//   };

//   return (
//     <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
//       <div
//         style={cardStyle}
//         onMouseEnter={() => setHovered(true)}
//         onMouseLeave={() => setHovered(false)}
//         onClick={openDocument}
//       >
//         <img src={document.coverArt} alt="Document Cover" style={imageStyle} />

//         <div style={infoStyle}>
//           <p style={titleStyle}>{formatTitle(document.title)}</p>
//           <p
//             style={publisherStyle}
//             onClick={(e) => {
//               e.stopPropagation();
//               if (document.publisherId) navigate(`/profile/${document.publisherId}`);
//             }}
//           >
//           {document.publisher || 'Unknown Publisher'}
//           </p>
//         </div>
//       </div>

//       <div style={statsBarStyle}>
//         <div style={statItemStyle}>
//           <FontAwesomeIcon icon={faEye} style={iconStyle} />
//           <h3>{document.viewCount || 0}</h3>
//         </div>
//         <div style={statItemStyle}>
//           <FontAwesomeIcon icon={faDownload} style={iconStyle} />
//           <h3>{document.downloadsCount || 0}</h3>
//         </div>
//         <div style={statItemStyle}>
//           <FontAwesomeIcon icon={faCommentDots} style={iconStyle} />
//           <h3>{document.commentsCount || 0}</h3>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default DocumentCard;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCommentDots, faDownload, faEye } from '@fortawesome/free-solid-svg-icons';

const DocumentCard = ({ document, backgroundColor }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const [bg, setBg] = useState(backgroundColor);

  const cardStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '280px',
    height: '120px',
    background: hovered
      ? `linear-gradient(135deg, ${bg}, #d3e0f3)`
      : `linear-gradient(135deg, ${bg}, #f7f9fc)`,
    borderRadius: '12px',
    boxShadow: hovered
      ? '0 8px 20px rgba(0, 0, 0, 0.2)'
      : '0 4px 10px rgba(0, 0, 0, 0.1)',
    padding: '15px',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease',
    transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
    cursor: 'pointer',
  };

  const imageStyle = {
    width: '100px',
    height: '100px',
    borderRadius: '8px',
    objectFit: 'cover',
  };

  const infoStyle = {
    flex: 1,
    marginLeft: '10px',
    textAlign: 'left',
  };

  const titleContainerStyle = {
    height: '56px', 
    overflow: 'hidden',
  };

  const titleStyle = {
    justifyContent: 'top',
    fontSize: '14px',
    fontWeight: 'bold',
    margin: 0,
    color: '#333',
    textTransform: 'uppercase',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: 4,
    WebkitBoxOrient: 'vertical',
    lineHeight: '1.2em',
    maxHeight: '3.6em',
  };

  const publisherTextStyle = {
    position: 'fixed',
    bottom: '1',
    marginTop: '15px',
    fontSize: '12px',
    color: '#000',
    fontWeight: '500',
    margin: '5px 0',
  };

  const publisherStyle = {
    fontSize: '12px',
    color: '#007BFF',
    cursor: 'pointer',
  };

  const statsBarStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: '8px',
    padding: '10px',
    width: '280px',
    height: '25px',
    marginTop: '10px',
    boxShadow: hovered 
    ? '0 4px 10px rgba(0, 0, 0, 0.2)'
    : '0 2px 5px rgba(0, 0, 0, 0.1)',
     background: hovered
      ? `linear-gradient(135deg, ${bg}, #d3e0f3)`
      : `#0a0a0a`,
      transition: 'transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease',
    transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
    cursor: 'pointer',
  };

  const statItemStyle = {
    textAlign: 'center',
    fontSize: '12px',
    color: '#fff',
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
  };

  const iconStyle = {
    fontSize: '18px',
    color: '#fff',
    marginRight: '5px',
  };

  const formatTitle = (title) => {
    if (!title) return '';
    return title.replace(/\.[^/.]+$/, '');
  };

  const openDocument = () => {
    navigate(`/document/${document._id}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={cardStyle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={openDocument}
      >
        <img src={document.coverArt} alt="Document Cover" style={imageStyle} />

        <div style={infoStyle}>
          {/* Title container with fixed height */}
          <div style={titleContainerStyle}>
            <p style={titleStyle}>{formatTitle(document.title)}</p>
          </div>

          {/* Published by section */}
          <p style={publisherTextStyle}>
            Published by: 
            <span
              style={publisherStyle}
              onClick={(e) => {
                e.stopPropagation();
                if (document.publisherId) navigate(`/profile/${document.publisherId}`);
              }}
            >
              {' '}{document.publisher || 'Unknown Publisher'}
            </span>
          </p>
        </div>

      </div>

      <div style={statsBarStyle}>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faEye} style={iconStyle} />
          <h3>{document.viewsCount || 0}</h3>
        </div>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faDownload} style={iconStyle} />
          <h3>{document.downloadsCount || 0}</h3>
        </div>
        <div style={statItemStyle}>
          <FontAwesomeIcon icon={faCommentDots} style={iconStyle} />
          <h3>{document.commentsCount || 0}</h3>
        </div>
      </div>
    </div>
  );
};

export default DocumentCard;

