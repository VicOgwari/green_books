import React, { useState, useEffect } from 'react';
import './Header.css';
import { NavLink } from 'react-router-dom';
import logo from "./Assets/logo512.png"; 


const Header = () => {
  const [userName, setUserName] = useState(null);
  const token = localStorage.getItem('userName');

  
  useEffect(() => {
    if (token) {
      setUserName(token);
      
    }else {
      console.log('No token found in localStorage');
    }
  }, []);

  return (
    <header className="header">
      <div className="title">
      <img
          src={logo} // Replace with the actual path to your icon
          alt="Web Icon"
          className="website-icon"
        />
        Green Books
      </div>
      <nav>
        <ul className="nav-links">
          <li className="nav-item">
            <NavLink to="/" className={({ isActive }) => isActive ? "active" : ""} end>
              Home
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink to="/library" className={({ isActive }) => isActive ? "active" : ""}>
              Library
            </NavLink>
          </li>
          <li className="nav-item nav-item1">
            <NavLink to="/studio" className={({ isActive }) => isActive ? "active" : ""}>
              Studio
            </NavLink>
          </li>
          <li className="nav-item nav-item2">
            <NavLink to="/publisher" className={({ isActive }) => isActive ? "active" : ""}>
              Publisher
            </NavLink>
          </li>
          <li className="nav-item profile-item">
            <NavLink to="/profile" className={({ isActive }) => isActive ? "active" : ""}>
              {userName ? userName : 'Sign up!'}
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
};

export default Header;

