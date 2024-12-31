import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';
import axios from 'axios';
import { format } from 'date-fns';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faThumbsDown, faThumbsUp } from '@fortawesome/free-solid-svg-icons';
import { jwtDecode } from "jwt-decode";
import SignIn from './Auth/SignIn';

const Home = ({schools}) => {
  const [blogPosts, setBlogPosts] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [isSignedIn, setSignedIn] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userId, setUserId] = useState('');
  const bottomRef = useRef(null); 
  const [selectedCategory, setSelectedCategory] = useState('All');

const filteredPosts = selectedCategory === 'All'
    ? blogPosts
    : blogPosts.filter((post) => post.category === selectedCategory);


  useEffect(() => {
    // Fetch blog posts from your backend
    const fetchBlogPosts = async () => {
      const token = localStorage.getItem('token');
      
      if (token) {
        setSignedIn(true)
        const decoded = jwtDecode(token);
        setUserId(decoded.userId);
      }

      try {
        const response = await axios.get('http://localhost:3500/api/blogs');
        setBlogPosts(response.data);
      } catch (error) {
        console.error('Error fetching blog posts:', error);
      }
    };
    fetchBlogPosts();
  }, []);

  function stripTags(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
}

const createPost = () => {
  window.open(`/blogEditor`, '_blank');
};

const openPost = (blogId) => {
  window.open(`/blogPost/${blogId}`, '_blank');
};

const openModal = () => {
  setIsModalOpen(true);
};

const closeModal = () => {
  setIsModalOpen(false);
};

const scrollToBottom = () => {
  bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
};

  return (
    <div>

       {isModalOpen && (
        <SignIn closeModal={closeModal}/>
      )}

      {/* Hero section */}
      <section className="hero">
        <div className="container">
          <h1>Welcome to the Online University Library</h1>
          <p>Your gateway to open-source university-level knowledge and resources.</p>
          <button   
            style={{marginBottom: "5px", MozMarginStart: "10px"}}          
            className="begin-button" 
            onClick={() => {
            localStorage.setItem('userName', "")
            localStorage.setItem('token', "")

          }}>Explore the Library</button>

          <button
            style={{MozMarginStart: '10px'}}
            className="begin-button" 
            onClick={scrollToBottom}>
                    Continue without reading
          </button>
        </div>

        <div className='categories'>
        {
        Object.keys(schools).map((school, index) => (
          <div className="category-card" key={index}>
            <h3>{school}</h3>
            <div style={{display: 'flex', justifyContent: 'space-around', marginTop: 'auto'}}>
      
            </div>
          </div>
          ))
      }

    

        </div>
      </section>


      <div className='categories'>

      {/* Testimonials section */}
      <section className="testimonials">
        <h2>Partners</h2>
        <div className="testimonials-container">
          <div className="testimonial-card">
            <img src="https://via.placeholder.com/80" alt="yns" />
            <p>"It's quite simple. Let's make university curriculum education open source. We might unlock unexpected treasures inside the ranks of the people."</p>
            <h4>- yNote Studios. </h4>
          </div>
          <div className="testimonial-card">
            <img src="https://via.placeholder.com/80" alt="gb" />
            <p>"Books are made of pages. Pages are made of trees. It's a long shot but to spare the trees we might have to digitize the books."</p>
            <h4>- Green Books </h4>
          </div>
          {/* <div className="testimonial-card">
            <img src="https://via.placeholder.com/80" alt="gpt" />
            <p>"Your sentiments go here...."</p>
            <h4>- Open A.I. </h4>
          </div> */}
        </div>
      </section>

      {/* How it works section */}
      <section className="how-it-works">
        <h2>What to expect</h2>
        <div className="steps-container">
          <div className="step">
            <h4 style={{color: 'white'}}>Library</h4>
            <p>You can get and publish university material inside the vast and conveniently sectioned library.</p>
          </div>
          <div className="step">
            <h4 style={{color: 'white'}}>Studio</h4>
            <p>Produce your very own high quality audio-visual lectures using the elaborate studio designed to provide a teaching environment. </p>
          </div>
          <div className="step">
            <h4 style={{color: 'white'}}>Publisher</h4>
            <p>The objective here is to de-centralize the classroom and digitize the university curriculum. You can publish university material (documents & lectures) for other researchers to find them. </p>
          </div>
         
        </div>
      </section>

      {/* Impact statistics section */}
      <section className="stats">
        <h2>Our Impact</h2>
        <div className="stats-container">
          <div className="stat">
            <h3>50k+</h3>
            <p>Books Available</p>
          </div>
          <div className="stat">
            <h3>20k+</h3>
            <p>Students Served</p>
          </div>
          <div className="stat">
            <h3>100+</h3>
            <p>Institutions Reached</p>
          </div>
        </div>
        <div className="institutions-box">
          <h3>Institutions List</h3>
          <ul>
            <li>Harvard University</li>
            <li>Stanford University</li>
            <li>Massachusetts Institute of Technology</li>
            <li>University of Oxford</li>
            <li>California Institute of Technology</li>
            <li>University of Cambridge</li>
            <li>Princeton University</li>
            <li>Yale University</li>
            <li>University of Chicago</li>
            <li>Imperial College London</li>
          </ul>
        </div>
      </section>

      </div>
      
    
      <div ref={bottomRef}></div>

       {/* Blog section */}
      <section className="blog-section">

      <button
          className="create-post-button"
          onClick={isSignedIn ? createPost : openModal}
        >
          Create a Post
        </button>
        <h2 style={{ color: 'white' }}>Popular Stories</h2>

        {/* Category Filter */}
        <div className="blog-filter">
          <label htmlFor="categoryFilter" style={{ color: 'white', marginRight: '10px' }}>
            Filter by category:
          </label>
          <select
            id="categoryFilter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ padding: '5px' }}
          >
            <option value="All">All</option>
            <option value="News">News</option>
            <option value="Literature">Literature</option>
            <option value="Arts & Culture">Arts & Culture</option>
            <option value="Science">Science</option>
            <option value="History">History</option>
          </select>
        </div>

        {/* Blog Posts */}
        <div className="blog-posts-container">
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post, index) => (
              <div
                key={index}
                className="blog-post-card"
                onClick={() => {
                  openPost(post._id);
                }}
              >
                {/* Post Title */}
                <h4>{post.title}</h4>

                {/* Display First Image if available */}
                {post.images && post.images.length > 0 && (
                  <img
                    src={post.images[0].url}
                    alt="Blog Preview"
                    className="blog-post-image"
                  />
                )}

                {/* Post Preview Content */}
                <p>{stripTags(post.content).substring(0, 170)}...</p>

                {/* Post Author and Stats */}
                <div className="blog-post-details">
                  <span style={{ marginBottom: '10px', color: "sienna" }}>By: {post.author}</span>
                  <div className="blog-post-stats">
                    <span>
                      {' '}
                      <FontAwesomeIcon icon={faEye} /> {post.viewCount || 0}
                    </span>
                    <span>
                      {' '}
                      <FontAwesomeIcon icon={faThumbsUp} /> {post.likeCount || 0}
                    </span>
                    <span>
                      {' '}
                      <FontAwesomeIcon icon={faThumbsDown} /> {post.dislikeCount || 0}
                    </span>
                    <span>
                      {' '}
                      Comments: {post.comments ? post.comments.length : 0}
                    </span>
                  </div>
                  <p style={{ fontWeight: 'bold' }}>
                    - {format(new Date(post.createdAt), 'PPPpp')} -
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p>No blog posts available yet. Be the first to create one!</p>
          )}
        </div>
      </section>


    </div>
  );
}

export default Home;
