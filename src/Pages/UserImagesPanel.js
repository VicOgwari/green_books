import React, { useState, useEffect } from 'react';
import './UserImagesPanel.css';

const UserImagesPanel = ({ userId, onImageSelect }) => {
    const [images, setImages] = useState([]);
    const TRIGGER = process.env.REACT_APP_TRIGGER;

    useEffect(() => {
        const fetchUserImages = async () => {
            try {
                const response = await fetch(`${TRIGGER}/api/users/${userId}/images`);
                const data = await response.json();
                setImages(data.images);
            } catch (error) {
                console.error("Error fetching user images:", error);
            }
        };

        fetchUserImages();
    }, [userId]);

    return (
        <div className="user-images-panel">
            <h3>Your Uploaded Images</h3>
            <div className="images-container">
                {images.length > 0 ? (
                    images.map((imageUrl, index) => (
                        <img
                            key={index}
                            src={imageUrl}
                            alt={`User image ${index + 1}`}
                            className="user-image"
                            onClick={() => onImageSelect(imageUrl)}
                        />
                    ))
                ) : (
                    <p>No images uploaded yet.</p>
                )}
            </div>
        </div>
    );
};

export default UserImagesPanel;
