import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import "./Header.css";
import logo from "./Assets/logo512.png";
import studioLogo from "./Assets/studio-icon.png";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers } from "@fortawesome/free-solid-svg-icons";

const Header = ({ participants = [], inviteSection }) => {
  const [userName, setUserName] = useState(null);
  const token = localStorage.getItem("userName");
  const [raisedHands, setRaisedHands] = useState({});
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const location = useLocation();
  const { title } = useParams(); 
  const studioId = title ? `lecture-${title}` : null; 
  const navigate = useNavigate();

  useEffect(() => {
    if (token) setUserName(token);
  }, [token]);

  const isLectureStudio = location.pathname.startsWith("/lecture/");
  const isLectureSharing = location.pathname.startsWith("/lecture-sharing/");
  const isBlogEditor = location.pathname.startsWith("/blogEditor/");

  let headerTitle = "Green Books";
  let headerLogo = logo;

  const toggleRaiseHand = async (userId) => {
    try {
        const newRaiseHandStatus = !raisedHands[userId];

        await fetch(`${TRIGGER}/api/lectures/${studioId}/raise-hand`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, raiseHand: newRaiseHandStatus }),
        });

        // ✅ Update Local State After Backend Confirms
        setRaisedHands((prev) => ({
            ...prev,
            [userId]: newRaiseHandStatus,
        }));
    } catch (error) {
        console.error("Error toggling raise hand:", error);
    }
};

  

  return (
    <header className="header">
      <div className="title" onClick={() => navigate("/")}>
        <img src={headerLogo} alt="Logo" className="website-icon"/>
        <h1>{headerTitle}</h1> 
      </div>


      {isLectureSharing && inviteSection}

      <nav>
        <ul className="nav-links">
          {!isLectureSharing && !isBlogEditor && (
            <>
              <li className="nav-item"><NavLink to="/">Home</NavLink></li>
              <li className="nav-item"><NavLink to="/library">Library</NavLink></li>
              <li className="nav-item"><NavLink to="/studio">Studio</NavLink></li>
              <li className="nav-item"><NavLink to="/publisher">Publisher</NavLink></li>
              {/* <li className="nav-item"><NavLink to="/about">About</NavLink></li> */}
              {/* <li className="nav-item"><NavLink to="/contact">Contact</NavLink></li> */}
              {/* <li className="nav-item"><NavLink to="/careers">Careers</NavLink></li> */}
              <li className="nav-item profile-item"><NavLink to="/profile">{userName || "Sign up!"}</NavLink></li>
            </>
          )}

        {isLectureSharing && (
            <>
                {participants.length > 0 ? (
                    <>
                        {participants.slice(0, 5).map((user) => (
                            <li 
                                key={user.userId} 
                                className={raisedHands[user.userId] ? "raised-hand" : ""}
                                onClick={() => toggleRaiseHand(user.userId)}
                            >
                                ✋ {user.userName}
                            </li>
                        ))}
                        {participants.length > 5 && (
                            <li className="participant-item">
                                <button className="more-participants-btn" onClick={() => alert(`More participants: ${participants.length}`)}>
                                    <FontAwesomeIcon icon={faUsers} /> +{participants.length - 5}
                                </button>
                            </li>
                        )}
                    </>
                ) : (
                    <li className="participant-placeholder">Waiting for participants...</li>
                )}
            </>
        )}

        </ul>
      </nav>


    </header>
  );
};

export default Header;
