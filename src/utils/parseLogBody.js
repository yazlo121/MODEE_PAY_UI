/**
 * Parses the log body field which contains multiple fields separated by " | "
 * @param {string} body - The raw body text from the log entry
 * @returns {Object} - Parsed object with mainMessage and extractedFields
 */
export const parseLogBody = (body) => {
  if (!body) {
    return {
      mainMessage: '',
      extractedFields: {}
    }
  }

  // Split by " | " to get main message and fields
  const parts = body.split(' | ')
  const mainMessage = parts[0] || ''
  const extractedFields = {}

  // Parse remaining parts as key-value pairs
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i].trim()
    // Handle different formats:
    // 1. "Key: value" format (e.g., "SenderCode: MOH_PBCC")
    // 2. "Key value" format without colon (e.g., "BillingNo 9641014172/H0010211")
    // 3. "type value" format
    // 4. "Message Id{value=...}" format
    
    if (part.includes(':')) {
      // Format: "Key: value"
      const [key, ...valueParts] = part.split(':')
      const keyName = key.trim()
      const value = valueParts.join(':').trim()
      if (keyName && value) {
        extractedFields[keyName] = value
      }
    } else if (part.startsWith('type ')) {
      // Format: "type PaymentNotificationMessage"
      extractedFields['type'] = part.replace('type ', '').trim()
    } else if (part.includes('{value=')) {
      // Format: "Message Id{value=...}"
      const match = part.match(/(\w+)\s*\{value=([^}]+)\}/)
      if (match) {
        extractedFields[match[1]] = match[2]
      }
    } else if (part.includes('ID ')) {
      // Format: "where ID xxxxx"
      const match = part.match(/ID\s+([^\s|]+)/)
      if (match) {
        extractedFields['MessageId'] = match[1]
      }
    } else {
      // Format without colon: "Key value" (e.g., "BillingNo 9641014172/H0010211")
      // Try to split by space and treat first word as key, rest as value
      const spaceMatch = part.match(/^(\w+)\s+(.+)$/)
      if (spaceMatch) {
        const keyName = spaceMatch[1].trim()
        const value = spaceMatch[2].trim()
        if (keyName && value) {
          extractedFields[keyName] = value
        }
      } else {
        // If no pattern matches, store as-is with a generic key
        extractedFields[`Field_${i}`] = part
      }
    }
  }

  return {
    mainMessage,
    extractedFields,
    rawBody: body
  }
}

/**
 * Formats the parsed body for display in table (shows main message + key fields)
 */
export const formatBodyForTable = (body, maxLength = 100) => {
  const parsed = parseLogBody(body)
  let display = parsed.mainMessage
  
  // Add key fields if they exist
  const keyFields = ['PmtRefNo', 'ReqUUID', 'SenderCode', 'BillingNumber', 'BillingNo']
  const foundFields = []
  
  for (const key of keyFields) {
    if (parsed.extractedFields[key]) {
      foundFields.push(`${key}: ${parsed.extractedFields[key]}`)
    }
  }
  
  if (foundFields.length > 0) {
    display += ' | ' + foundFields.join(' | ')
  }
  
  if (display.length > maxLength) {
    return display.substring(0, maxLength) + '...'
  }
  
  return display
}
