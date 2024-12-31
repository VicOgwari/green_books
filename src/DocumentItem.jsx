import React from 'react'


const DocumentItem = ({document}) => {
  return (
    <div className='container'>
        <div className='document'>
            <div>
                <p> {document.year} </p>
            </div>

            <div>
                <img src={document.poster} />
            </div>

            <div>
                <span> {document.type} </span>
                <p> {document.title} </p>
            </div>

        </div>

    </div>
  )
}

export default DocumentItem
