import Header from "./Header"
import Footer from "./Footer"
import { useState, useEffect, useRef } from 'react'
import DepartmentShelf from "./DepartmentShelf"
import { BrowserRouter, Routes, Route, useParams, useLocation } from "react-router-dom"
import Studio from "./Pages/Studio"
import NotFound from "./Pages/NotFound"
import BlogEditor from "./Pages/BlogEditor"
import AllBlogsPage from "./Pages/AllBlogsPage"
import Home from "./Home"
import UsersGrid from "./Pages/UsersGrid"
import DocumentViewer from "./Pages/DocumentViewer"
import Library from "./Pages/Library"
import ProfilePage from "./Pages/ProfilePage"
import About from "./Pages/About"
import Contact from "./Pages/Contact"
import Careers from "./Pages/Careers"
import LectureRecorder from "./Pages/LectureRecorder"
import LectureSharing from "./Pages/LectureSharing"
import Publisher from "./Pages/Publisher"
import { jwtDecode } from "jwt-decode"
import EditProfilePage from "./Pages/EditProfilePage"
import BlogPostView from "./Pages/BlogPostView"
import Developer from "./Developer"
import './App.css'
import PrivacyPolicy from "./Pages/PrivacyPolicy"
import TermsOfService from "./Pages/TermsOfService"
import { HelmetProvider } from "react-helmet-async"
import SignIn from "./Auth/SignIn"
import Agriculture from "./Assets/Agriculuture.jpg"
import Architecture from "./Assets/Architecture.jpg"
import Business from "./Assets/Business.jpg"
import Confucius from "./Assets/Confucius Institute.jpg"
import Economics from "./Assets/Economics.jpg"
import Education from "./Assets/Education.jpg"
import Engineering from "./Assets/Engineering and Technology.jpg"
import Environmental from "./Assets/Environmental Studies.jpg"
import Film from "./Assets/Film and Media studies.jpg"
import Hospitality from "./Assets/Hospitality and Tourism Management.jpg"
import Humanities from "./Assets/Humanities & Social Sciences.jpg"
import Law from "./Assets/Law.jpg"
import Medicine from "./Assets/Medicine.jpg"
import Peace from "./Assets/Peace and Security.jpg"
import Visual from "./Assets/Visual and Performing Arts.jpg"
import Applied from "./Assets/applied human sciences.jpg"
import PublicHealth from "./Assets/Public Health.jpg"
import PureApplied from "./Assets/pure and applied science.jpg"
import useQRTracker from "./useQRTracker";



function App() {
  
  const [currentUser, setCurrentUser] = useState();
  const [userId, setUserId] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [inviteLink, setInviteLink] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const token = localStorage.getItem('token');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const { title } = useParams(); 
  const location = useLocation();
  const studioId = location.pathname.includes("/lecture-sharing/") ? `lecture-${title}` : null;


  useQRTracker();

  const deferredPromptRef = useRef(null);

  useEffect(() => {
      // 🔍 Initial check on mount
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    if (isRunningStandalone) {
      console.log("📱 App is already installed and running standalone");
      setIsInstalled(true);
    } else {
      console.log("🌐 App is not installed yet");
    }

    const handler = (event) => {
      event.preventDefault();
      deferredPromptRef.current = event;
      setInstallPrompt(event); // update state so button shows
      console.log("💾 'beforeinstallprompt' event captured");
    };

    window.addEventListener("beforeinstallprompt", handler);

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setInstallPrompt(null); // hide button
      deferredPromptRef.current = null;
    });

    if (token) {
        const decoded = jwtDecode(token);
        setIsSignedIn(true);
        setUserId(decoded.userId);
        // fetchUserData(userId);
      }

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);


  
  const handleInstall = async () => {
    if (isSignedIn) {
      if (installPrompt) {
        installPrompt.prompt();

        const choice = await installPrompt.userChoice;
        if (choice.outcome === "accepted") {
          console.log("✅ User installed the app");

          await fetch(`${TRIGGER}/api/general-data/increment-install`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ userId }),
          });
        }

        // Clear prompt after use
        setInstallPrompt(null);
        deferredPromptRef.current = null;
      }
    } else {
      if (
        window.confirm(
          "Please sign in to install the app. Would you like to sign in now?"
        )
      ) {
        setIsModalOpen(true);
      }
    }
  };
   
  // const fetchUserData = async (userId) => {
  //   try {
  //     const token = localStorage.getItem('token');
  //     if (!token) {
  //       throw new Error('No token found');
  //     }

  //     const currentUserResponse = await axios.get(`${TRIGGER}/api/users/${userId}`, {
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     setCurrentUser(currentUserResponse.data);
            
   
  //   } catch (error) {
  //     console.error('Error fetching user data:', error);
  //     if (error.message === 'No token found') {
  //     }
  //   } 
  // };

 
 


 

  const schools = {
    "Agriculture & Enterprise Development": {
      imageSrc: Agriculture,
      bookCount: 0,
      userCount: 0,
    },
    "Applied Human Sciences": {
      imageSrc: Applied,
      bookCount: 0,
      userCount: 0,
    },
    "Business": {
      imageSrc: Business,
      bookCount: 0,
      userCount: 0,
    },
    "Economics": {
      imageSrc: Economics,
      bookCount: 0,
      userCount: 0,
    },
    "Education": {
      imageSrc: Education,
      bookCount: 0,
      userCount: 0,
    },
    "Engineering & Technology": {
      imageSrc: Engineering,
      bookCount: 0,
      userCount: 0,
    },
    "Environmental Studies": {
      imageSrc: Environmental,
      bookCount: 0,
      userCount: 0,
    },
    "Hospitality & Tourism": {
      imageSrc: Hospitality,
      bookCount: 0,
      userCount: 0,
    },
    "Humanities & Social Sciences": {
      imageSrc: Humanities,
      bookCount: 0,
      userCount: 0,
    },
    "Law": {
      imageSrc: Law,
      bookCount: 0,
      userCount: 0,
    },
    "Medicine": {
      imageSrc: Medicine,
      bookCount: 0,
      userCount: 0,
    },
    "Public Health": {
      imageSrc: PublicHealth,
      bookCount: 0,
      userCount: 0,
    },
    "Pure & Applied Sciences": {
      imageSrc: PureApplied,
      bookCount: 0,
      userCount: 0,
    },
    "Visual & Performing Art": {
      imageSrc: Visual,
      bookCount: 0,
      userCount: 0,
    },
    "Confucius Institute": {
      imageSrc: Confucius,
      bookCount: 0,
      userCount: 0,
    },
    "Peace & Security Studies": {
      imageSrc: Peace,
      bookCount: 0,
      userCount: 0,
    },
    "Creative Arts, Film & Media Studies": {
      imageSrc: Film,
      bookCount: 0,
      userCount: 0,
    },
    "Architecture": {
      imageSrc: Architecture,
      bookCount: 0,
      userCount: 0,
    },
  };

  const generateInviteLink = () => {
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/join-lecture/${studioId}`;
    setInviteLink(link);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteLink).then(() => {
        alert("Invite link copied to clipboard!");
    }).catch(err => console.error("Failed to copy:", err));
  };
  

  return (
      <div className='App'>
        <Header participants={participants}
          inviteSection={(
            <div className="invite-container">
                <h3>📢 Invite Participants</h3>
                {!inviteLink ? (
                    <button onClick={generateInviteLink} className="smallButton">
                        Generate Link
                    </button>
                ) : (
                    <div className="linkContainer">
                        <input type="text" value={inviteLink} readOnly className="smallInput" />
                        <button onClick={copyToClipboard} className="smallButton">📋</button>
                    </div>
                )}
            </div>
          )}
        />

        {/* Install Button */}
        {!isInstalled && installPrompt && (
          <button className="install-btn" onClick={handleInstall}>
            📲 Install WebApp
          </button>
        )}

        {isModalOpen && <SignIn closeModal={() => setIsModalOpen(false)} />}

        <Routes>
            <Route exact path="/" element={<Home schools={schools} userId={userId}/>} />
            <Route path="/library" element={<Library schools={schools}/>} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/blogs" element={<AllBlogsPage />} />
            <Route path="/developer" element={<Developer />} />
            <Route path="/about" element={<About />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/publisher" element={<Publisher/>} />
            <Route path="/blogEditor/:blogId?" element={<BlogEditor userId={userId} />} />
            <Route path="/blog-post/:slugAndId" element={<BlogPostView />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:userId/followers" element={<UsersGrid type="followers" />} />
            <Route path="/profile/:userId/following" element={<UsersGrid type="following" />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/edit-profile" element={<EditProfilePage/>} />
            <Route path="/departmentShelf/:school" element={<DepartmentShelf />} />
            <Route path="/lecture/:title" element = {<LectureRecorder/>} />
            <Route path="/lecture-sharing/:title" element={<LectureSharing setParticipants={setParticipants} />} />
            <Route path="/document/:slugAndId" element = {<DocumentViewer/>} />
            <Route path="/profile/:userId" element={<ProfilePage/>} />
            <Route path="*" element={<NotFound />} />
        </Routes>          

        <Footer/>
      </div>
    
  );
}

export default App;
