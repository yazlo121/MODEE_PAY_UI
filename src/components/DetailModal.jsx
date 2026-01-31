import React from 'react'
import VerifyButton from './VerifyButton'
function DetailModal({ record, onClose }) {
  if (!record) return null

  // Get table column keys (passed from DataTable)
  const tableColumnKeys = record._tableColumns || []
  
  // Get all fields from the record (excluding the _tableColumns helper)
  const allFields = Object.keys(record).filter(key => key !== '_tableColumns')
  
  // Get the fields that are shown in the table (first 5 fields)
  const tableFields = tableColumnKeys.length > 0 
    ? tableColumnKeys 
    : allFields.slice(0, 5)
  
  // Get the remaining fields (hidden fields that should show in detail view)
  const detailFields = allFields.filter(field => !tableFields.includes(field))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Record Details</h2>
          <div className="modal-header-actions">
            <VerifyButton recordId={record.id} size="medium" />
            <button className="close-btn" onClick={onClose}>
              ×
            </button>
          </div>
        </div>
        
        <div className="modal-body">
          <div className="details-section">
            <div className="details-list">
              {tableFields.map((field, index) => (
                <div key={field} className={`detail-row ${index % 2 === 0 ? 'even' : 'odd'}`}>
                  <span className="detail-label">{field}:</span>
                  <span className="detail-value">{record[field]}</span>
                </div>
              ))}
            </div>
          </div>

          {detailFields.length > 0 && (
            <div className="details-section">
              <h3>Additional Details</h3>
              <div className="details-list">
                {detailFields.map((field, index) => (
                  <div key={field} className={`detail-row ${index % 2 === 0 ? 'even' : 'odd'}`}>
                    <span className="detail-label">{field}:</span>
                    <span className="detail-value">{record[field]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="close-button">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default DetailModal
