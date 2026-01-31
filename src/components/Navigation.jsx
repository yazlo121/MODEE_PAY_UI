import React from 'react'
import { Link, useLocation } from 'react-router-dom'
function Navigation() {
  const location = useLocation()

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/'
    }
    return location.pathname === path
  }

  return (
    <nav className="navigation">
      <Link 
        to="/" 
        className={`nav-link ${isActive('/') ? 'active' : ''}`}
      >
        Table
      </Link>
      <Link 
        to="/dashboard" 
        className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
      >
        Dashboard
      </Link>
    </nav>
  )
}

export default Navigation
