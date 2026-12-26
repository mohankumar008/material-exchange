import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const linkClass = ({ isActive }) => "nav-link" + (isActive ? " active" : "");

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

  const handleLogout = () => {
    close();
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">ME</span>
          Material Exchange
        </Link>

        <nav className={"nav-links" + (open ? " open" : "")}>
          <NavLink to="/" end className={linkClass} onClick={close}>
            Listings
          </NavLink>
          <NavLink to="/create" className={linkClass} onClick={close}>
            Add Listing
          </NavLink>
          <NavLink to="/my-listings" className={linkClass} onClick={close}>
            My Listings
          </NavLink>
          <NavLink to="/requests" className={linkClass} onClick={close}>
            Requests
          </NavLink>
          <NavLink to="/dashboard" className={linkClass} onClick={close}>
            Dashboard
          </NavLink>

          {/* Phone-la mattum theriyum */}
          <div className="nav-mobile-user">
            <span>{user?.name}</span>
            <button className="btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </nav>

        <div className="nav-right">
          <NotificationBell />
          <span className="nav-user">{user?.name}</span>
          <button
            className="btn-outline btn-sm nav-logout"
            onClick={handleLogout}
          >
            Logout
          </button>
          <button
            className="menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
