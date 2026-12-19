import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import ListingsMap from "../components/ListingsMap";

const CATEGORIES = [
  "tiles",
  "paint",
  "cement",
  "wood",
  "pipes",
  "sand-bricks",
  "electrical",
  "others",
];
const CONDITIONS = ["new", "like-new", "used"];

export default function Listings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [filters, setFilters] = useState({
    category: "",
    condition: "",
    maxKm: 50,
  });
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [message, setMessage] = useState("");
  const [view, setView] = useState("list");

  const fetchListings = async () => {
    const params = {};
    if (filters.category) params.category = filters.category;
    if (filters.condition) params.condition = filters.condition;
    if (coords) {
      params.lat = coords.lat;
      params.lng = coords.lng;
      params.maxKm = filters.maxKm;
    }
    const { data } = await api.get("/listings", { params });
    setListings(data);
  };

  useEffect(() => {
    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, coords]);

  const handleChange = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });

  const useMyLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setMessage("Location permission kudukkala"),
    );
  };

  const requestListing = async (id) => {
    try {
      await api.post("/requests", { listingId: id, message: "Interested" });
      setMessage("Request anuppiyaachu!");
      fetchListings();
    } catch (err) {
      setMessage(err.response?.data?.message || "Request failed");
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <h2>Available Materials</h2>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => setView("list")} disabled={view === "list"}>
          List
        </button>
        <button onClick={() => setView("map")} disabled={view === "map"}>
          Map
        </button>
      </div>

      <div
        style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}
      >
        <select
          name="category"
          value={filters.category}
          onChange={handleChange}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          name="condition"
          value={filters.condition}
          onChange={handleChange}
        >
          <option value="">Any condition</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button onClick={useMyLocation}>Near me</button>
        {coords && (
          <>
            <select name="maxKm" value={filters.maxKm} onChange={handleChange}>
              {[5, 10, 25, 50, 100].map((k) => (
                <option key={k} value={k}>
                  {k} km
                </option>
              ))}
            </select>
            <button onClick={() => setCoords(null)}>Clear location</button>
          </>
        )}
      </div>

      {message && <p style={{ color: "green" }}>{message}</p>}

      {listings.length === 0 && (
        <p>
          {coords
            ? `${filters.maxKm} km kulla listings illa. Radius athigapaduthunga or "Clear location" click pannunga.`
            : "Listings edhuvum illa."}
        </p>
      )}

      {view === "map" ? (
        <ListingsMap
          listings={listings}
          userCoords={coords}
          onRequest={requestListing}
          currentUserId={user.id}
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 16,
          }}
        >
          {listings.map((l) => (
            <div
              key={l._id}
              style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12 }}
            >
              {l.images[0] && (
                <img
                  src={import.meta.env.VITE_API_URL + l.images[0]}
                  alt={l.title}
                  style={{
                    width: "100%",
                    height: 160,
                    objectFit: "cover",
                    borderRadius: 4,
                  }}
                />
              )}
              <h3>{l.title}</h3>
              <p>
                {l.category} | {l.condition}
              </p>
              <p>
                {l.quantity} {l.unit} | {l.price === 0 ? "Free" : `₹${l.price}`}
              </p>
              <p>{l.address}</p>
              {l.distanceMeters !== undefined && (
                <p>{(l.distanceMeters / 1000).toFixed(1)} km away</p>
              )}
              <p>
                Seller: {l.seller?.name}{" "}
                {l.seller?.ratingCount > 0 &&
                  `⭐ ${l.seller.ratingAvg} (${l.seller.ratingCount})`}
              </p>
              {l.seller?._id !== user.id && (
                <button onClick={() => requestListing(l._id)}>Request</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
