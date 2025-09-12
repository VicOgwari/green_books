// UsersGrid.jsx
import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {jwtDecode} from "jwt-decode";          // <--- default import
import "./UsersGrid.css";

const UsersGrid = ({ type }) => {
  const [users, setUsers] = useState([]);
  const [currentUid, setCurrentUid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingIds, setLoadingIds] = useState(new Set()); // per-user button loading
  const navigate = useNavigate();
  const { userId } = useParams();  // profile owner id (for followers/following lists)
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const decoded = jwtDecode(token);
        setCurrentUid(decoded.userId);

        // fetch current user following list
        const { data: currentUser } = await axios.get(
          `${TRIGGER}/api/users/${decoded.userId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const followingIds = currentUser.following?.map((u) => u.toString()) || [];

        // figure out which list to fetch
        let endpoint = "";
        if (type === "followers") endpoint = `/api/users/${userId}/followers`;
        else if (type === "following") endpoint = `/api/users/${userId}/following`;
        else if (type === "discover") endpoint = `/api/users/discover`;

        const res = await axios.get(`${TRIGGER}${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // attach isFollowing flag
        const list = (res.data.users || []).map((u) => ({
          ...u,
          isFollowing: followingIds.includes(u._id.toString()),
        }));

        setUsers(list);
      } catch (err) {
        console.error("❌ Failed to fetch users:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [userId, type, TRIGGER]);


  const handleFollow = async (targetId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        // optional: open signin modal
        return alert("Please sign in to follow users.");
      }

      // prevent double-click / concurrent toggles
      setLoadingIds((prev) => new Set(prev).add(targetId));

      const decoded = jwtDecode(token);
      const currentUserId = decoded.userId || decoded.sub;

      // POST to the target user's follow endpoint (targetId)
      const res = await axios.post(
        `${TRIGGER}/api/users/${targetId}/follow`,
        { currentUserId: currentUserId, fcmToken: localStorage.getItem("fcmToken") }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // backend should return { isFollowing, followersCount, followingCount }
      const { isFollowing, followersCount, followingCount } = res.data;

      // Update the specific user in the array
      setUsers((prev) =>
        prev.map((u) =>
          u._id === targetId
            ? { ...u, isFollowing: !!isFollowing, followersCount: followersCount ?? u.followersCount }
            : u
        )
      );
    } catch (err) {
      console.error("❌ Error toggling follow:", err);
      alert("Could not toggle follow. Try again.");
    } finally {
      setLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
    }
  };

  if (loading) return <p>⏳ Loading users...</p>;

  return (
    <div className="users-grid">
      {users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        users.map((user) => {
          const isSelf = user._id === currentUid;
          const btnLoading = loadingIds.has(user._id);
          return (
            <div key={user._id} className="user-card">
              <img
                src={user.picture || "https://via.placeholder.com/100"}
                alt={user.name}
                className="user-avatar"
                onClick={() => navigate(`/profile/${user._id}`)}
              />
              <h3 className="user-name">{user.name}</h3>
              <p className="user-university">🎓 {user.university || "Not specified"}</p>
              <p className="user-bio">{user.bio || "No bio available"}</p>

              {isSelf ? (
                <button className="follow-btn view" onClick={() => navigate(`/profile/${user._id}`)}>
                  View Profile
                </button>
              ) : (
                <button
                  className={`follow-btn ${user.isFollowing ? "unfollow" : ""}`}
                  disabled={btnLoading}
                  onClick={() => handleFollow(user._id)}
                >
                  {btnLoading ? (user.isFollowing ? "Unfollowing..." : "Following...") : (user.isFollowing ? "Unfollow" : "Follow")}
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export default UsersGrid;
