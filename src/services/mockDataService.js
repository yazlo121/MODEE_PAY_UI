// Shared mock data service - will be replaced with API calls later
// Using real samples from backend_logs.csv that contain " | " separator

// Real sample templates from CSV (only those with " | " separator)
const bodyTemplates = [
  'Received Payment-Notification Response | SenderCode: MOH_PBCC | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Validating Payment Notification Response | SenderCode: MOH_PBCC | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Processing Payment Notification Response | SenderCode: MOH_PBCC | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Persisting Payment-Notification Response | SenderCode: MOH_PBCC | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'received request in envelope transformer where ID 05404256-daea-4649-842f-778288d935c2 | type PaymentNotificationMessage',
  'Done Persisting Completion, Notifications and Bills Updates | PmtRefNo : 6c3444616f4a40c7a908019d0468d527111',
  'Received Payment Completion Request | ReqUUID: da926428-cac9-4961-add7-1d0a92b9a652 | SenderCode: ARABCHANNEL | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Validating Payment Completion Request | PmtRefNo : 6c3444616f4a40c7a908019d0468d527111',
  'Processing Accepted-Payment-Completion | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Persisting Payment Completion | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Payment Initiation Response generated successfully | ResUUID: 80e7f0d7-9a9e-4a58-9985-1a494a6ffe9a | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Done Persisting Payment-Completion | PmtRefNo : 6c3444616f4a40c7a908019d0468d527111',
  'Payment Initiation Persisted Successfully | ReqUUID: f30d7c04-0aec-44d1-b651-43a970ef628e | InqRefNo: 439b9af1-79bb-4771-be58-e692b84403d7 | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Processing Payment Initiation Request | ReqUUID: f30d7c04-0aec-44d1-b651-43a970ef628e | InqRefNo: 439b9af1-79bb-4771-be58-e692b84403d7 | PmtRefNo: 6c3444616f4a40c7a908019d0468d527111',
  'Received Payment Initiation Request | ReqUUID: f30d7c04-0aec-44d1-b651-43a970ef628e | SenderCode: ARABPSP | BillerCode: MOH_PBCC | ServiceCode: PHSF | BillingNumber: 9641014172/H0010211',
  'Process PostInquiry Responses successfully | InqRefNo: 439b9af1-79bb-4771-be58-e692b84403d7 | BillingNo 9641014172/H0010211',
  'Done Validation Successfully for Pull response | InqRefNo: 439b9af1-79bb-4771-be58-e692b84403d7 | Biller: MOH_PBCC | Service: PHSF | BillingNo: 9641014172/H0010211',
  'Done Persist pull response and bills Successfully | inqRefNo: 439b9af1-79bb-4771-be58-e692b84403d7 | Biller: MOH_PBCC | Service: PHSF | BllingNo: 9641014172/H0010211',
  'Done Processing Post Inquiry| ReqUUID 65ae4cf7-e129-47bf-8135-4687c23d9f3f | BillingNumber :9641014172/H0010211',
  'Prepare Pull Request Successfully | PullReqUUID: 1ffa0f34-36d2-454f-b37b-15e63155e5bc | InqReqUUID 65ae4cf7-e129-47bf-8135-4687c23d9f3f | billingNumber : 9641014172/H0010211',
  'Complete Persisting PostPaidInquiry | ReqUUID 65ae4cf7-e129-47bf-8135-4687c23d9f3f | BillingNo : 9641014172/H0010211 | BillerCode : MOH_PBCC | ServiceCode : PHSF',
  'Done Validate Post-Inquiry | ReqUUID 65ae4cf7-e129-47bf-8135-4687c23d9f3f | BillerCode MOH_PBCC | ServiceCode PHSF | BillingNumber 9641014172/H0010211',
  'Received postInquiryRequest| ReqUUID 65ae4cf7-e129-47bf-8135-4687c23d9f3f | SenderCode ARABPSP | BillerCode MOH_PBCC | ServiceCode PHSF | BillingNumber 9641014172/H0010211',
  'Process Biller Availability Request | Sender Code: ARABPSP | Biller Code: MOH_PBCC',
  'Exception Occurs: Payment Notification integration for PmtRefNo: b3e28bb8a8c2475b8e963b415ff80c0f111, Exception Message: CircuitBreaker \'http://N/A\' is OPEN and does not permit further calls',
  'Payment Notification integration for PmtRefNo: b3e28bb8a8c2475b8e963b415ff80c0f111 returned 503 Http Status Code',
  'Unexpected Exception Occurs While Handling Payment Notification Message, RequestUUID: 330ae919-2820-423c-acb6-e8fdba4922df, Receiver: ARABPSP'
]

const scopeNames = [
  'com.progressoft.ebpp.model.paymentnotification.PaymentNotificationModel',
  'com.progressoft.ebpp.model.paymentcompletion.PaymentCompletionModel',
  'com.progressoft.ebpp.model.paymentinitiation.PaymentInitiationModel',
  'com.progressoft.ebpp.model.postpaidbillpull.PostPaidPull',
  'com.progressoft.ebpp.model.postpaidbillinquiry.PostPaidInquiry',
  'com.progressoft.communication.Dispatcher$DispatcherThread',
  'com.progressoft.communication.InwardMessageConsumer',
  'com.progressoft.ebpp.pscommunication.envelope.EBPPEnvelopeMessageParser',
  'com.progressoft.ebpp.pscommunication.handler.notification.PaymentNotificationMessageHandler',
  'com.progressoft.ebpp.usecases.systemavailability.SystemAvailabilityUseCase',
  null
]

const severities = ['INFO', 'ERROR']

// Helper to generate UUID-like strings
function generateUUID(seed) {
  const chars = '0123456789abcdef'
  let result = ''
  for (let i = 0; i < 32; i++) {
    result += chars[(seed + i) % chars.length]
  }
  return result.substring(0, 8) + '-' + result.substring(8, 12) + '-' + result.substring(12, 16) + '-' + result.substring(16, 20) + '-' + result.substring(20, 32)
}

// Helper to replace UUIDs and numbers in template
function customizeTemplate(template, index) {
  let customized = template
  
  // Replace UUIDs with new ones
  const uuidPattern = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g
  customized = customized.replace(uuidPattern, () => generateUUID(index + Math.floor(Math.random() * 1000)))
  
  // Replace PmtRefNo values
  const pmtRefPattern = /PmtRefNo[:\s]+[a-f0-9]+/gi
  customized = customized.replace(pmtRefPattern, (match) => {
    const prefix = match.split(/[:\s]+/)[0]
    const newRef = Array.from({length: 32}, () => Math.floor(Math.random() * 16).toString(16)).join('') + '111'
    return `${prefix}: ${newRef}`
  })
  
  // Replace billing numbers
  const billingPattern = /\d{10}\/H\d{7}/g
  customized = customized.replace(billingPattern, () => {
    const num = Math.floor(9000000000 + Math.random() * 1000000000)
    return `${num}/H${Math.floor(1000000 + Math.random() * 1000000)}`
  })
  
  // Replace InqRefNo
  const inqRefPattern = /InqRefNo[:\s]+[a-f0-9-]+/gi
  customized = customized.replace(inqRefPattern, (match) => {
    const prefix = match.split(/[:\s]+/)[0]
    return `${prefix}: ${generateUUID(index + 100)}`
  })
  
  return customized
}

export const generateMockData = () => {
  const mockRecords = []
  
  // Generate 65 records (between 60-70)
  for (let i = 1; i <= 65; i++) {
    const baseTime = new Date('2025-11-13T09:11:54Z')
    const timestamp = new Date(baseTime.getTime() - (65 - i) * 60000) // Spread over last 65 minutes
    
    const templateIndex = (i - 1) % bodyTemplates.length
    const body = customizeTemplate(bodyTemplates[templateIndex], i)
    
    // Determine severity based on body content
    const severity = body.includes('Exception') || body.includes('ERROR') || body.includes('503') 
      ? 'ERROR' 
      : severities[Math.floor(Math.random() * severities.length)]
    
    // Match scope name to body content
    let scopeName = scopeNames[Math.floor(Math.random() * scopeNames.length)]
    if (body.includes('Payment Notification')) {
      scopeName = 'com.progressoft.ebpp.model.paymentnotification.PaymentNotificationModel'
    } else if (body.includes('Payment Completion')) {
      scopeName = 'com.progressoft.ebpp.model.paymentcompletion.PaymentCompletionModel'
    } else if (body.includes('Payment Initiation')) {
      scopeName = 'com.progressoft.ebpp.model.paymentinitiation.PaymentInitiationModel'
    } else if (body.includes('PostInquiry') || body.includes('postInquiry')) {
      scopeName = 'com.progressoft.ebpp.model.postpaidbillinquiry.PostPaidInquiry'
    } else if (body.includes('Pull') || body.includes('pull')) {
      scopeName = 'com.progressoft.ebpp.model.postpaidbillpull.PostPaidPull'
    } else if (body.includes('envelope transformer')) {
      scopeName = 'com.progressoft.ebpp.pscommunication.envelope.EBPPEnvelopeMessageParser'
    } else if (body.includes('Message Id') || body.includes('parse Message')) {
      scopeName = 'com.progressoft.communication.InwardMessageConsumer'
    } else if (body.includes('Processing object')) {
      scopeName = 'com.progressoft.communication.Dispatcher$DispatcherThread'
    } else if (body.includes('Exception Occurs') || body.includes('Payment Notification integration')) {
      scopeName = 'com.progressoft.ebpp.pscommunication.handler.notification.PaymentNotificationMessageHandler'
    } else if (body.includes('Biller Availability')) {
      scopeName = 'com.progressoft.ebpp.usecases.systemavailability.SystemAvailabilityUseCase'
    }
    
    // Derive payment status for KPIs: success | pending | failed | reversed
    let payment_status = 'success'
    if (severity === 'ERROR') payment_status = 'failed'
    else if (body.includes('Exception') || body.includes('503') || body.includes('CircuitBreaker')) payment_status = 'failed'
    else if (body.includes('Processing') || body.includes('Received') || body.includes('Persisting') || body.includes('Validating')) payment_status = 'pending'
    else if (body.toLowerCase().includes('reversed')) payment_status = 'reversed'

    mockRecords.push({
      id: i,
      timestamp: timestamp.toISOString(),
      severity_text: severity,
      scope_name: scopeName,
      body: body,
      payment_status,
      original_format: 'CSV',
      log_source: 'backend_logs.csv',
      extracted_at: new Date().toISOString()
    })
  }

  return mockRecords
}
