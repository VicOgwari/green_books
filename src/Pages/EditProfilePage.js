import React, { useState } from 'react';
import './EditProfilePage.css';
import { useNavigate } from 'react-router-dom';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../friebaseConfig';
import ProgressBar from '../ProgressBar';

const EditProfilePage = () => {
  const [formData, setFormData] = useState({
    name: localStorage.getItem('userName') || "",
    phone: "",
    bio: localStorage.getItem('bio') || "",
    location: localStorage.getItem('location') || "",
    school: localStorage.getItem('school') || "",
    department: localStorage.getItem('department') || "",
    university: localStorage.getItem('university') || "",
  });

  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState([]);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPicture(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((field) => {
      if (!formData[field]) {
        newErrors[field] = `${field} is required.`;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
  
    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      payload.append(key, value);
    });
  

    
    if (picture) {
      const storageRef = ref(storage, `user-profile-pictures/${picture.name || 'user-profile'}-${Date.now()}`);
      const uploadTask = uploadBytesResumable(storageRef, picture);
  
      uploadTask.on(
        "state_changed",
        (snapshot) => {
          setUploading(true);
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress((prevProgress) => {
            const existingFile = prevProgress.find(({ fileName }) => fileName === picture.name);
            if (existingFile) {
              return prevProgress.map((item) =>
                item.fileName === picture.name ? { ...item, progress: Math.round(progress) } : item
              );
            } else {
              return [...prevProgress, { fileName: picture.name, progress: Math.round(progress) }];
            }
          });
        },
        (error) => {
          setUploading(false);
          setUploadProgress([]);
          console.error("Upload error:", error);
          alert(`Failed to upload ${picture.name}`);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            payload.append('pictureUrl', downloadURL);
  
            const token = localStorage.getItem('token');
            if (!token) throw new Error('No token found');
  
            const response = await fetch(`${TRIGGER}/api/edit-profile`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
              },
              body: payload,
            });
  
            const data = await response.json();
            if (response.ok) {
              localStorage.setItem('university', formData.university);
              localStorage.setItem('bio', formData.bio);
              localStorage.setItem('phone', formData.phone);
              localStorage.setItem('school', formData.school);
              localStorage.setItem('department', formData.department);
              localStorage.setItem('location', formData.location);
              navigate('/profile');
            } else {
              console.error("Error updating profile:", data.message);
            }
          } catch (error) {
            console.error("Error updating profile:", error);
          } finally {
            setUploading(false);
            setUploadProgress([]);
          }
        }
      );
    }
  };

  return (
    <div className="profile-container">
      <h2>Edit Profile</h2>   
      <div className="image-preview">
        <img src={preview || "default-avatar.png"} alt="Profile Preview" />
      </div>

      <div className="form-group">
        <label>Upload Picture (Optional)</label>
        <input type="file" onChange={handleImageChange} />
      </div>

      {Object.entries(formData).map(([field, value]) => (
        <div className="form-group" key={field}>
          <label>{field.charAt(0).toUpperCase() + field.slice(1)} (Required)</label>
          <input
            type="text"
            style={{color: 'white'}}
            name={field}
            value={value}
            onChange={handleInputChange}
          />
          {errors[field] && <span className="error">{errors[field]}</span>}
        </div>
      ))}

      <button onClick={handleSave} className="save-button">
        Save Changes
      </button>

      {uploadProgress
        .map(({ fileName, progress }, index) => (
          <ProgressBar
            key={fileName}
            fileName={fileName}
            progress={progress}
            onDismiss={undefined}
          />
      ))}
    </div>
  );
};

export default EditProfilePage;
