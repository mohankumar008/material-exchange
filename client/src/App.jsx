import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Listings from "./pages/Listings";
import ListingDetail from "./pages/ListingDetail";
import CreateListing from "./pages/CreateListing";
import MyListings from "./pages/MyListings";
import EditListing from "./pages/EditListing";
import Requests from "./pages/Requests";
import Dashboard from "./pages/Dashboard";

function Protected({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return (
    <>
      <Navbar />
      <main className="container">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Protected>
            <Listings />
          </Protected>
        }
      />
      <Route
        path="/listings/:id"
        element={
          <Protected>
            <ListingDetail />
          </Protected>
        }
      />
      <Route
        path="/create"
        element={
          <Protected>
            <CreateListing />
          </Protected>
        }
      />
      <Route
        path="/my-listings"
        element={
          <Protected>
            <MyListings />
          </Protected>
        }
      />
      <Route
        path="/listings/:id/edit"
        element={
          <Protected>
            <EditListing />
          </Protected>
        }
      />
      <Route
        path="/requests"
        element={
          <Protected>
            <Requests />
          </Protected>
        }
      />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <Dashboard />
          </Protected>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Routes>
  );
}
