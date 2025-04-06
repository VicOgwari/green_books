import Header from "./Header"
import Footer from "./Footer"
import { useState, useEffect } from 'react'
import DepartmentShelf from "./DepartmentShelf"
import { BrowserRouter, Routes, Route, useParams, useLocation } from "react-router-dom"
import Studio from "./Pages/Studio"
import BlogEditor from "./Pages/BlogEditor"
import AllBlogsPage from "./Pages/AllBlogsPage"
import Home from "./Home"
import DocumentViewer from "./Pages/DocumentViewer"
import Library from "./Pages/Library"
import ProfilePage from "./Pages/ProfilePage"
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



function App() {
  
  let userId;
  const [currentUser, setCurrentUser] = useState();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [inviteLink, setInviteLink] = useState("");
  const token = localStorage.getItem('token');
  const TRIGGER = process.env.REACT_APP_TRIGGER;
  const { title } = useParams(); 
  const location = useLocation();
  const studioId = location.pathname.includes("/lecture-sharing/") ? `lecture-${title}` : null;



  useEffect(() => {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault(); 
      setInstallPrompt(event);
    });

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
    });
  }, []);

  const handleInstall = () => {
    if (installPrompt) {
      installPrompt.prompt();
      installPrompt.userChoice.then((choice) => {
        if (choice.outcome === "accepted") {
          console.log("User installed the app.");
        }
      });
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

  if (token) {
    const decoded = jwtDecode(token);
    userId = decoded.userId;
    // fetchUserData(userId);
  }
 


 

  const schools = {
    "Agriculture & Enterprise Development": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Agriculuture.png?alt=media&token=b5d46e53-48d9-44e9-8d4d-a31d35ede1c2",
      bookCount: 0,
      userCount: 0,
    },
    "Applied Human Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/applied%20human%20sciences.png?alt=media&token=d1d75fc0-4adf-43a4-8159-919fcbe0c45c",
      bookCount: 0,
      userCount: 0,
    },
    "Business": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Business.png?alt=media&token=8ecb41b0-ff0e-48b9-95c1-fb6d20a63e78",
      bookCount: 0,
      userCount: 0,
    },
    "Economics": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Economics.png?alt=media&token=3da2b8bf-28f3-4471-98e9-ac19643ced0e",
      bookCount: 0,
      userCount: 0,
    },
    "Education": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Education.png?alt=media&token=573939c5-57d6-44ff-8c0e-d40c91244d15",
      bookCount: 0,
      userCount: 0,
    },
    "Engineering & Technology": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Engineering%20and%20Technology.png?alt=media&token=ab05dc6f-d17c-4574-ad77-4e0773f1ef46",
      bookCount: 0,
      userCount: 0,
    },
    "Environmental Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Environmental%20Studies.png?alt=media&token=8942bc3a-8499-4c08-afd4-da8ccf78980b",
      bookCount: 0,
      userCount: 0,
    },
    "Hospitality & Tourism": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Hospitality%20and%20Tourism%20Management.png?alt=media&token=046f4125-d099-4b8f-929a-cc7c7ad29dcf",
      bookCount: 0,
      userCount: 0,
    },
    "Humanities & Social Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Humanities%20%26%20Social%20Sciences.png?alt=media&token=decef3e6-892c-4173-8d86-8f58ed93cf0a",
      bookCount: 0,
      userCount: 0,
    },
    "Law": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Law.png?alt=media&token=c10ecce1-fb45-4641-bc62-4f441053bfcf",
      bookCount: 0,
      userCount: 0,
    },
    "Medicine": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Medicine.png?alt=media&token=99454dee-70d2-45c0-9337-133934a18ca5",
      bookCount: 0,
      userCount: 0,
    },
    "Public Health": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Public%20Health.png?alt=media&token=b51b375e-06b9-451f-9090-d8801bd74506",
      bookCount: 0,
      userCount: 0,
    },
    "Pure & Applied Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/pure%20and%20applied%20science.webp?alt=media&token=e69a7678-fdb8-4e6d-8008-1408c3b48786",
      bookCount: 0,
      userCount: 0,
    },
    "Visual & Performing Art": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Visual%20and%20Performing%20Arts.png?alt=media&token=d5cca70a-44ac-4c6d-affa-b5ebe1ba612d",
      bookCount: 0,
      userCount: 0,
    },
    "Confucius Institute": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Confucius%20Institute.png?alt=media&token=dd927ba4-4d33-4dfb-8b1f-133dcfaa36d2",
      bookCount: 0,
      userCount: 0,
    },
    "Peace & Security Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Peace%20and%20Security.png?alt=media&token=aa6361d5-92cb-42b3-bfe7-a976e7e12ece",
      bookCount: 0,
      userCount: 0,
    },
    "Creative Arts, Film & Media Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Film%20and%20Media%20studies.png?alt=media&token=2b5b1446-d97c-46a4-ba9b-1643da96be8c",
      bookCount: 0,
      userCount: 0,
    },
    "Architecture": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Architecture.png?alt=media&token=0baa0b3e-8298-4974-828c-d51cacc544ca",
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

        <Routes>
            <Route exact path="/" element={<Home schools={schools}/>} />
            <Route path="/library" element={<Library schools={schools}/>} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/blogs" element={<AllBlogsPage />} />
            <Route path="/developer" element={<Developer />} />
            <Route path="/publisher" element={<Publisher/>} />
            <Route path="/blogEditor/:blogId?" element={<BlogEditor userId={userId} />} />
            <Route path="/blog-post/:slugAndId" element={<BlogPostView />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/edit-profile" element={<EditProfilePage/>} />
            <Route path="/departmentShelf/:school" element={<DepartmentShelf />} />
            <Route path="/lecture/:title" element = {<LectureRecorder/>} />
            <Route path="/lecture-sharing/:title" element={<LectureSharing setParticipants={setParticipants} />} />
            <Route path="/document/:id" element = {<DocumentViewer/>} />
            <Route path="/profile/:userId" element={<ProfilePage/>} />
        </Routes>          

        <Footer/>
      </div>
    
  );
}

export default App;
