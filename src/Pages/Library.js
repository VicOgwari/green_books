import React, { useRef } from 'react'
import SchoolItem from '../SchoolItem';
import { useState, useEffect } from 'react';
import axios from 'axios';

const Library = ({schools}) => {

    const [updatedSchools, setUpdatedSchools] = useState(schools); // Local state for dynamic updates
    const schoolContainerRef = useRef(null); // Using useRef to reference the school container
    const TRIGGER = process.env.REACT_APP_TRIGGER;
    useEffect(() => {
      const updateCounts = async () => {
        try {
          const { data } = await axios.get(`${TRIGGER}/api/fetch-general`);
          const updatedData = { ...schools };
          const { booksBySchool, usersBySchool } = data;
          Object.keys(updatedData).forEach((schoolName) => {
            updatedData[schoolName].bookCount = booksBySchool[schoolName] || 0; // Default to 0 if undefined
            updatedData[schoolName].userCount = usersBySchool[schoolName] || 0; // Default to 0 if undefined
          });
  
          // Update local state with the new data
          setUpdatedSchools(updatedData);
        
        } catch (error) {
          console.log("Error updating counts", error);
        } 
      };

      updateCounts()
    }, []);
  

    
    
    const containerStyle = {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', // Automatically adjusts the number of columns
      gap: '10px', // Spacing between grid items
      overflowX: 'auto',
      padding: '10px 0',
      scrollBehavior: 'smooth', // Smooth scroll behavior for horizontal overflow
    };
    
   
    
  
      
      const boxStyle = {
        flex: '0 0 auto', // Prevent the boxes from shrinking or expanding
        borderRadius: '10px',
        position: 'relative',
        overflow: 'hidden', // Ensures image doesn't overflow the box
        background: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
        border: '2px solid #ccc',
        borderColor: '#000',
        boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '250px',
        height: '300px', // Fixed height for consistency
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column', // Stack elements vertically
        justifyContent: 'space-between', // Space between main content and sidebar
       // justifyContent: 'flex-end', // Push text to the bottom
        transition: 'transform 0.3s ease, box-shadow 0.3s ease', // Smooth transition for hover effect
      };

      // const selectedBoxStyle = {
      //   ...boxStyle,
      //   background: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
      //   boxShadow: '0px 6px 8px rgba(0, 0, 0, 0.2)',
      // };

      const boxHoverStyle = {
        ...boxStyle,
        background: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
        boxShadow: '0px 6px 8px rgba(0, 0, 0, 0.2)',
        transform: 'scale(1.05)', // Slightly enlarges the box on hover
      };
      
      const imageStyle = {
        width: '90%',
        height: '80%', // Image takes up most of the box
        objectFit: 'cover', // Cover the box area while maintaining aspect ratio
      };
      
      const textStyle = {
        backgroundColor: 'rgba(255, 255, 255, 0.8)', // Semi-transparent background for text
        padding: '10px',
        width: '100%',
        boxSizing: 'border-box',
      };

      const sidebarStyle = {
        display: 'flex',
        justifyContent: 'center',
        overflowX: 'auto', // Enable horizontal scrolling
        flexDirection: 'row',
        alignItems: 'center',
        padding: '10px',
        borderTop: '2px solid #ccc',
        backgroundColor: '#f8f9fa',
      };

      const logoStyle = {
        flex: '0 0 auto', // Ensure logos don't shrink and take up space as needed
        width: '20px',
        height: '20px',
        margin: '0 3px',
        objectFit: 'cover'
      };

      const buttonContainerStyle = {
        marginTop: '20px',
        display: 'flex',
        justifyContent: 'center',
        gap: '20px', // Spacing between the scroll buttons
      };
      
      const buttonStyle = {
        padding: '10px 20px',
        fontSize: '16px',
        cursor: 'pointer',
        border: 'none',
        borderRadius: '5px',
        backgroundColor: '#007bff',
        color: '#fff',
        transition: 'background-color 0.3s',
      };
      
      buttonStyle[':hover'] = {
        backgroundColor: '#0056b3',
      };

      
      
      
      
  return (
    <div style={{ textAlign: 'center',   background: 'linear-gradient(135deg,rgb(220, 246, 101) 0%, #0b52a8 100%)', padding: '20px'}}>
      <h1 style={{fontSize: '3rem', color: 'white'}}> University Library </h1>   
      {/* <p style={{fontSize: '1.2rem', maxWidth: '800px', margin: '0 auto 30px',
         lineHeight: '1.5', color: '#ffff'}}> 
         Explore various fields of tertiary education. This is an initaitive to make university-level education open source. 
         Join the course and begin publishing and acquiring research papers and curriculum modules from this university library today.  </p> */}
      <div style={containerStyle} ref = {schoolContainerRef}>
      {Object.keys(updatedSchools).map((school, index) => ( 
        <SchoolItem
          key={index}
          label={school}
          imageSrc={updatedSchools[school].imageSrc} // Use updatedSchools instead of schools
          bookCount={updatedSchools[school].bookCount} // Use updated book count
          userCount={updatedSchools[school].userCount} // Use updated user count
        />
      ))}

      </div>

    </div>
  )
}

export default Library