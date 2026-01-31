# MODEE UI

A modern React frontend application for displaying and managing data records.

## Features

- **Data Table**: Displays 10 important fields in a responsive table
- **Filters**: Filterable search inputs for all displayed columns
- **Detail View**: Click on any row to view complete record details in a modal
- **Responsive Design**: Works on desktop and mobile devices

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
src/
  ├── components/
  │   ├── DataTable.jsx       # Main table component
  │   ├── TableFilters.jsx    # Filter inputs component
  │   └── DetailModal.jsx     # Detail view modal
  ├── App.jsx                 # Main app component
  ├── main.jsx                # Entry point
  └── index.css               # Global styles
```

## Configuration

### Updating Column Names

Edit `src/components/DataTable.jsx` and update the `COLUMNS` array with your actual column names:

```javascript
const COLUMNS = [
  { key: 'field1', label: 'Your Field Name 1' },
  { key: 'field2', label: 'Your Field Name 2' },
  // ... etc
]
```

### API Integration

When ready to connect to your backend:

1. Create an API service file (e.g., `src/services/api.js`)
2. Replace the mock data in `DataTable.jsx` with API calls
3. Update the data fetching logic to use your endpoints

## Notes

- Currently uses mock data for demonstration
- All 10 table fields have filters
- Entire table rows are clickable to view details
- Detail modal shows all fields including those not displayed in the table
