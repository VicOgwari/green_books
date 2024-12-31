import React, { useState } from 'react';
import Modal from 'react-modal';
import './UploadModal.css'; // For any custom modal styling

const fileIcons = {
  'application/pdf': 'pdf',
  'application/msword': 'word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'word',
  'application/vnd.ms-excel': 'excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'excel'
};

const UploadModal = ({ isOpen, onRequestClose, onFinalSubmit }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileDetails, setFileDetails] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Functions moved inside the modal

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files).filter(file => Object.keys(fileIcons).includes(file.type));
    if (files.length > 0) {
      setSelectedFiles(files);
      setFileDetails(files.map(() => ({
        school: '',
        department: '',
        description: '',
        levels: [],
        isTestPaper: false,
        isCourseContent: false,
        publisher: ''
      })));
      setCurrentIndex(0);
    } else {
      alert('Select a document (PDF or MS Office documents)');
    }
  };

  const handleDescriptionChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].description = e.target.value;
    setFileDetails(updatedFileDetails);
  };

  const handleLevelChange = (e) => {
    const { value, checked } = e.target;
    const updatedFileDetails = [...fileDetails];
    if (checked) {
      updatedFileDetails[currentIndex].levels.push(value);
    } else {
      updatedFileDetails[currentIndex].levels = updatedFileDetails[currentIndex].levels.filter(level => level !== value);
    }
    setFileDetails(updatedFileDetails);
  };

  const handleTestPaperChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isTestPaper = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isCourseContent = false;
    }
    setFileDetails(updatedFileDetails);
  };

  const handleCourseContentChange = (e) => {
    const updatedFileDetails = [...fileDetails];
    updatedFileDetails[currentIndex].isCourseContent = e.target.checked;
    if (e.target.checked) {
      updatedFileDetails[currentIndex].isTestPaper = false;
    }
    setFileDetails(updatedFileDetails);
  };

  const handleSchoolChange = (e) => {
    const school = e.target.value;
    setSelectedSchool(school);
    setSelectedDepartment('');
  };

  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value);
  };

  const handleSubmit = async () => {
    if (selectedFiles.length === 0 || !selectedSchool || !selectedDepartment) {
      alert('School or department details missing.');
      return;
    }

    if (fileDetails[currentIndex].description === "" || fileDetails[currentIndex].levels.length === 0) {
      alert('Fill in all sections.');
      return;
    }

    const formData = new FormData();
    selectedFiles.forEach((file, index) => {
      formData.append('file-input', file);
      formData.append(`description`, fileDetails[index].description);
      formData.append(`levels`, fileDetails[index].levels);
      formData.append(`isTestPaper`, fileDetails[index].isTestPaper);
      formData.append(`isCourseContent`, fileDetails[index].isCourseContent);
      formData.append(`school`, selectedSchool);
      formData.append(`department`, selectedDepartment);
    });

    // Pass the form data to the parent via callback
    onFinalSubmit(formData);
    handleCloseModal();
  };

  const handleCloseModal = () => {
    setSelectedFiles([]);
    setFileDetails([]);
    setSelectedSchool('');
    setSelectedDepartment('');
    onRequestClose();
  };

  return (
    <Modal isOpen={isOpen} onRequestClose={handleCloseModal} contentLabel="Upload Documents">
      <div className="modal-content">
        <h2>Upload Your Documents</h2>
        <input type="file" multiple onChange={handleFileChange} />
        {selectedFiles.length > 0 && (
          <>
            <div className="file-info">
              <p>Selected file: {selectedFiles[currentIndex].name}</p>
              <textarea
                value={fileDetails[currentIndex].description}
                onChange={handleDescriptionChange}
                placeholder="Enter description"
              />
              {/* Add levels selection, test paper, course content */}
              <label>School:</label>
              <input type="text" value={selectedSchool} onChange={handleSchoolChange} placeholder="Select School" />
              <label>Department:</label>
              <input type="text" value={selectedDepartment} onChange={handleDepartmentChange} placeholder="Select Department" />
              {/* Add more inputs as needed */}
            </div>

            <div className="modal-controls">
              <button onClick={handleSubmit}>Submit</button>
              <button onClick={handleCloseModal}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default UploadModal;
