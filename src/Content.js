import React from 'react'

const Content = ({handleNameChange, handleClick2, handleClick3, name}) => {

  

  return (
    <main>
        <p> Hello {name}! </p>
        <button onClick={handleNameChange}> Change name(REACT) </button>
        <button onClick={() => handleClick2("Test button")}> Click pass </button>
        <button onClick={(e) => handleClick3(e)}> Click the EVENT </button>
    </main>
  )
}

export default Content
