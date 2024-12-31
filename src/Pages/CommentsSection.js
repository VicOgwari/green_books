import { faThumbsDown, faThumbsUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import React, { useState, useEffect } from 'react';

const CommentsSection = ({ scrollToPage, documentId }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [replyComment, setReplyComment] = useState('');
  const [expandedReplies, setExpandedReplies] = useState({});  
  const [replyTo, setReplyTo] = useState(null);
  const userName = localStorage.getItem('userName');
  const token = localStorage.getItem('token');
  let userId;


  const MAX_VISIBLE_REPLIES = 2; // Limit of visible replies initially
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await axios.get(`http://localhost:3500/api/documents/${documentId}/comments`);
        // Reverse replies for each comment
        const reversedComments = response.data.map((comment) => ({
          ...comment,
          replies: comment.replies.reverse(), // Reverse the replies array
        }));

        // Reverse the order of comments
        setComments(reversedComments.reverse());
      } catch (error) {
        console.error('Error fetching comments:', error);
      }
    };
    loadComments();
  }, [documentId]);

 
  const handleCommentSubmit = async () => {
    try {
      if (token) {
        const decoded = jwtDecode(token);
        userId = decoded.userId;
      }

      const newCommentData = {
        _id: `temp-${Date.now()}`, // Temporary ID for optimistic updates
        text: newComment,
        author: userName,
        authorId: userId,
        likes: 0,
        dislikes: 0,
        replies: [],
      };

      // Update UI optimistically
      setComments((prevComments) => [newCommentData, ...prevComments]);
      setNewComment('');

      // Call the backend to save the comment
      await axios.post(
        `http://localhost:3500/api/documents/${documentId}/comments`,
        { text: newComment, author: userName, authorId: userId },
        { headers: { 'Content-Type': 'application/json' } }
      );

      // Optionally reload comments for the final state
    } catch (error) {
      console.error('Error submitting comment:', error);
    }
  };

  const handleReplySubmit = async (commentId) => {
    try {
      if (token) {
        const decoded = jwtDecode(token);
        userId = decoded.userId;
      }

      const newReplyData = {
        _id: `temp-reply-${Date.now()}`, // Temporary ID for optimistic updates
        text: replyComment,
        author: userName,
        authorId: userId,
        likes: 0,
        dislikes: 0,
      };

      // Update UI optimistically
      setComments((prevComments) =>
        prevComments.map((comment) =>
          comment._id === commentId
            ? { ...comment, replies: [newReplyData, ...comment.replies] }
            : comment
        )
      );

      setReplyComment('');
      setReplyTo(null);

      // Call the backend to save the reply
      await axios.post(
        `http://localhost:3500/api/documents/${documentId}/comments/${commentId}/replies`,
        { text: replyComment, author: userName, authorId: userId }
      );

      // Optionally reload comments for the final state
    } catch (error) {
      console.error('Error submitting reply:', error);
    }
  };

  const updateReaction = async (commentId, replyId = null, reactionType) => {
    try {
      // Update UI optimistically
      setComments((prevComments) =>
        prevComments.map((comment) => {
          if (comment._id === commentId) {
            if (replyId) {
              return {
                ...comment,
                replies: comment.replies.map((reply) =>
                  reply._id === replyId
                    ? { ...reply, [reactionType]: (reply[reactionType] || 0) + 1 }
                    : reply
                ),
              };
            }
            return { ...comment, [reactionType]: (comment[reactionType] || 0) + 1 };
          }
          return comment;
        })
      );

      // Call the backend to save the reaction
      let url = '';
      if (replyId) {
        url = `http://localhost:3500/api/documents/${documentId}/comments/${commentId}/${replyId}/reaction`;
      } else {
        url = `http://localhost:3500/api/documents/${documentId}/comments/${commentId}/reaction`;
      }
      await axios.patch(url, { reactionType });
    } catch (error) {
      console.error('Error updating reaction:', error);
    }
  };



  return (
    <div style={{ maxWidth: '600px', margin: '20px auto', fontFamily: 'Arial, sans-serif' }}>
      <div
        style={{
          maxHeight: '300px',
          overflowY: 'auto',
          border: '1px solid #ddd',
          borderRadius: '5px',
          background: '#f9f9f9',
          padding: '10px',
        }}
      >
        {comments.map((comment) => (
          <div
            key={comment._id}
            style={{
              marginBottom: '20px',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '5px',
              background: '#fff',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
            }}
          >
            <p style={{ margin: '5px 0', color: '#333' }}>
              <strong>{comment.author}:</strong> {comment.text}
            </p>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '10px' }}>
              <FontAwesomeIcon
                icon={faThumbsUp}
                style={{ cursor: 'pointer', color: 'green' }}
                onClick={() => updateReaction(comment._id, null, 'likes')}
              />
              <span style={{ color: 'green' }}>{comment.likes}</span>
              <FontAwesomeIcon
                icon={faThumbsDown}
                style={{ cursor: 'pointer', color: 'red' }}
                onClick={() => updateReaction(comment._id, null, 'dislikes')}
              />
              <span style={{ color: 'red' }}>{comment.dislikes}</span>
              <button
                style={{
                  marginLeft: 'auto',
                  padding: '5px 10px',
                  background: '#007bff',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                }}
                onClick={() => setReplyTo(replyTo === comment._id ? null : comment._id)}
              >
                Reply
              </button>
            </div>

            {/* Reply Input */}
            {replyTo === comment._id && (
              <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  value={replyComment}
                  onChange={(e) => setReplyComment(e.target.value)}
                  placeholder="Write a reply..."
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '5px',
                  }}
                />
                <button
                  onClick={() => handleReplySubmit(comment._id)}
                  style={{
                    padding: '10px 20px',
                    background: '#007bff',
                    color: '#fff',
                    height: '40px',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer',
                  }}
                >
                  Submit
                </button>
              </div>
            )}
            {/* Replies Section */}
            {comment.replies.length > 0 && (
              <div
                style={{
                  marginLeft: '20px',
                  borderLeft: '2px solid #ddd',
                  paddingLeft: '10px',
                  marginTop: '10px',
                }}
              >
                {/* Replies Display */}
                {comment.replies
                  .slice(0, expandedReplies[comment._id] ? comment.replies.length : MAX_VISIBLE_REPLIES)
                  .map((reply) => (
                    <div
                      key={reply._id}
                      style={{
                        marginBottom: '10px',
                        padding: '10px',
                        border: '1px solid #ddd',
                        borderRadius: '5px',
                        background: '#f0f0f0',
                      }}
                    >
                      <p style={{ margin: '5px 0', color: '#333' }}>
                        <strong>{reply.author}:</strong> {reply.text}
                      </p>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '10px' }}>
                        <FontAwesomeIcon
                          icon={faThumbsUp}
                          style={{ cursor: 'pointer', color: 'green' }}
                          onClick={() => updateReaction(comment._id, reply._id, 'likes')}
                        />
                        <span style={{ color: 'green' }}>{reply.likes}</span>
                        <FontAwesomeIcon
                          icon={faThumbsDown}
                          style={{ cursor: 'pointer', color: 'red' }}
                          onClick={() => updateReaction(comment._id, reply._id, 'dislikes')}
                        />
                        <span style={{ color: 'red' }}>{reply.dislikes}</span>
                      </div>
                    </div>
                  ))}

                {/* Show All Replies Button */}
                {comment.replies.length > MAX_VISIBLE_REPLIES && !expandedReplies[comment._id] && (
                  <button
                    style={{
                      background: 'none',
                      color: 'blue',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '5px',
                    }}
                    onClick={() => setExpandedReplies((prev) => ({ ...prev, [comment._id]: true }))}
                  >
                    Show All Replies
                  </button>
                )}

                {/* Show Less Replies Button */}
                {expandedReplies[comment._id] && (
                  <button
                    style={{
                      background: 'none',
                      color: 'blue',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '5px',
                    }}
                    onClick={() => setExpandedReplies((prev) => ({ ...prev, [comment._id]: false }))}
                  >
                    Show Less Replies
                  </button>
                )}
              </div>
            )}


             

          </div>
        ))}

      </div>

      {/* Add New Comment */}
      <div style={{ marginTop: '20px' }}>
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          style={{
            width: '100%',
            padding: '10px',
            border: '1px solid #ddd',
            borderRadius: '5px',
          }}
        />
        <button
          onClick={handleCommentSubmit}
          style={{
            marginTop: '10px',
            width: '100%',
            padding: '10px',
            background: '#007bff',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          Submit
        </button>
      </div>
    </div>
  );

};

export default CommentsSection;
