import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav
      style={{
        display: "flex",
        gap: 16,
        padding: 16,
        borderBottom: "1px solid #ccc",
        alignItems: "center",
      }}
    >
      <strong>Material Exchange</strong>
      <Link to="/">Listings</Link>
      <Link to="/create">Add Listing</Link>
      <Link to="/requests">Requests</Link>
      <Link to="/dashboard">Dashboard</Link>
      <span style={{ marginLeft: "auto" }}>Hi, {user?.name}</span>
      <NotificationBell/>
      <button onClick={handleLogout}>Logout</button>
    </nav>
  );
}
