import React from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { ToastProvider } from "./contexts/ToastContext"
import MainLayout from "./layouts/MainLayout"
import TablePage from "./pages/TablePage"
import DetailPage from "./pages/DetailPage"
import Dashboard from "./pages/Dashboard"
import ReportingPage from "./pages/ReportingPage"

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/logs" element={<TablePage />} />
          <Route path="/reporting" element={<ReportingPage />} />
          <Route path="/record/:id" element={<DetailPage />} />
        </Route>
      </Routes>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
