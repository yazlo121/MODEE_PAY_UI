// Verification status persistence service
// Stores verification status in localStorage for persistence across sessions
// When real API is integrated, this can be updated to sync with backend

const STORAGE_KEY = 'modee_verification_status'

/**
 * Get verification status for a record
 * @param {string|number} recordId - The ID of the record
 * @returns {string|null} - 'verified', 'unverified', or null if not verified yet
 */
export const getVerificationStatus = (recordId) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    
    const statuses = JSON.parse(stored)
    return statuses[String(recordId)] || null
  } catch (error) {
    console.error('Error reading verification status:', error)
    return null
  }
}

/**
 * Save verification status for a record
 * @param {string|number} recordId - The ID of the record
 * @param {boolean} verified - Whether the record is verified (true) or unverified (false)
 */
export const saveVerificationStatus = (recordId, verified) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const statuses = stored ? JSON.parse(stored) : {}
    
    // Save as 'verified' or 'unverified' string
    statuses[String(recordId)] = verified ? 'verified' : 'unverified'
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses))
  } catch (error) {
    console.error('Error saving verification status:', error)
  }
}

/**
 * Clear verification status for a record (optional utility)
 * @param {string|number} recordId - The ID of the record
 */
export const clearVerificationStatus = (recordId) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return
    
    const statuses = JSON.parse(stored)
    delete statuses[String(recordId)]
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses))
  } catch (error) {
    console.error('Error clearing verification status:', error)
  }
}

/**
 * Get all verification statuses (useful for debugging or bulk operations)
 * @returns {Object} - Object mapping recordId to status
 */
export const getAllVerificationStatuses = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch (error) {
    console.error('Error reading all verification statuses:', error)
    return {}
  }
}
