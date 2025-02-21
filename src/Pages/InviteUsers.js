import React, { useState } from "react";

const InviteUsers = ({ studioId }) => {
  const [inviteLink, setInviteLink] = useState("");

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
    <div style={styles.inviteContainer}>
      <h3>📢 Invite Participants</h3>

      {!inviteLink ? (
        <button onClick={generateInviteLink} style={styles.button}>
          Generate Invite Link
        </button>
      ) : (
        <div style={styles.linkContainer}>
          <input type="text" value={inviteLink} readOnly style={styles.input} />
          <button onClick={copyToClipboard} style={styles.button}>📋 Copy</button>
        </div>
      )}
    </div>
  );
};

const styles = {
  inviteContainer: {
    backgroundColor: "#28283a",
    padding: "15px",
    borderRadius: "5px",
    marginBottom: "20px",
    textAlign: "center",
    color: "white",
  },
  button: {
    backgroundColor: "#42ba96",
    color: "#fff",
    padding: "10px 15px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginTop: "10px",
  },
  linkContainer: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "10px",
  },
  input: {
    flex: "1",
    padding: "10px",
    borderRadius: "5px",
    border: "1px solid #ddd",
    fontSize: "14px",
  },
};

export default InviteUsers;
