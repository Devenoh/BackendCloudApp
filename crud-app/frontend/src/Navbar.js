import React from 'react';

function Navbar({ user, page, onNavigate, onLogout }) {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark sticky-top">
      <div className="container-fluid">
        <span className="navbar-brand">SCARLET</span>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarContent"
          aria-controls="navbarContent" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <button className={`nav-link border-0 bg-transparent${page === 'dashboard' ? ' active' : ''}`} onClick={() => onNavigate('dashboard')}>Home</button>
            </li>
            <li className="nav-item">
              <button className={`nav-link border-0 bg-transparent${page === 'subscriptions' ? ' active' : ''}`} onClick={() => onNavigate('subscriptions')}>Subscriptions</button>
            </li>
          </ul>
          <ul className="navbar-nav align-items-center">
            <li className="nav-item"><span className="nav-link">Welcome, {user.username}</span></li>
            <li className="nav-item"><button className="btn btn-outline-light btn-sm ms-2" onClick={onLogout}>Logout</button></li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
