import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user, logout } = useAuth();
  return (
    <div style={{ padding: 24 }}>
      <h2>Material Exchange</h2>
      <p>Vanakkam, {user?.name}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
