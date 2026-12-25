import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const linkClass = ({ isActive }) => "nav-link" + (isActive ? " active" : "");

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">ME</span>
          Material Exchange
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Listings
          </NavLink>
          <NavLink to="/create" className={linkClass}>
            Add Listing
          </NavLink>
          <NavLink to="/my-listings" className={linkClass}>
            My Listings
          </NavLink>
          <NavLink to="/requests" className={linkClass}>
            Requests
          </NavLink>
          <NavLink to="/dashboard" className={linkClass}>
            Dashboard
          </NavLink>
        </nav>

        <div className="nav-right">
          <NotificationBell />
          <span className="nav-user">{user?.name}</span>
          <button className="btn-outline btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
