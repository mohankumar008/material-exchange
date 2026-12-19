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

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

export default function Listings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [filters, setFilters] = useState({
    category: "",
    condition: "",
    maxKm: 50,
  });
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [message, setMessage] = useState(null); // { type, text }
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
      () =>
        setMessage({ type: "error", text: "Location permission kudukkala" }),
    );
  };

  const requestListing = async (id) => {
    try {
      await api.post("/requests", { listingId: id, message: "Interested" });
      setMessage({ type: "success", text: "Request anuppiyaachu!" });
      fetchListings();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Request failed",
      });
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Available Materials</h2>
          <p>Unga area la irukkura leftover construction materials</p>
        </div>
        <div className="segmented">
          <button onClick={() => setView("list")} disabled={view === "list"}>
            List
          </button>
          <button onClick={() => setView("map")} disabled={view === "map"}>
            Map
          </button>
        </div>
      </div>

      <div className="filters">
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

        <span className="spacer" />

        {coords && (
          <>
            <select name="maxKm" value={filters.maxKm} onChange={handleChange}>
              {[5, 10, 25, 50, 100].map((k) => (
                <option key={k} value={k}>
                  Within {k} km
                </option>
              ))}
            </select>
            <button className="btn-outline" onClick={() => setCoords(null)}>
              Clear location
            </button>
          </>
        )}
        <button className="btn-primary" onClick={useMyLocation}>
          Near me
        </button>
      </div>

      {message && (
        <div
          className={
            "alert " +
            (message.type === "error" ? "alert-error" : "alert-success")
          }
        >
          {message.text}
        </div>
      )}

      {listings.length === 0 && (
        <div className="empty">
          {coords
            ? `${filters.maxKm} km kulla listings illa. Radius athigapaduthunga or "Clear location" click pannunga.`
            : "Listings edhuvum illa."}
        </div>
      )}

      {view === "map" ? (
        <ListingsMap
          listings={listings}
          userCoords={coords}
          onRequest={requestListing}
          currentUserId={user.id}
        />
      ) : (
        <div className="listing-grid">
          {listings.map((l) => (
            <div key={l._id} className="listing-card">
              {l.images[0] ? (
                <img
                  className="listing-img"
                  src={imgSrc(l.images[0])}
                  alt={l.title}
                />
              ) : (
                <div className="listing-img-empty">No image</div>
              )}

              <div className="listing-body">
                <div className="tags">
                  <span className="tag">{l.category}</span>
                  <span className="tag">{l.condition}</span>
                  <span className={"badge badge-" + l.status}>{l.status}</span>
                </div>

                <h3>{l.title}</h3>

                <p className="price">
                  {l.price === 0 ? "Free" : `₹${l.price}`}
                  <span className="meta">
                    {" "}
                    · {l.quantity} {l.unit}
                  </span>
                </p>

                <p className="meta">{l.address}</p>
                {l.distanceMeters !== undefined && (
                  <p className="meta">
                    {(l.distanceMeters / 1000).toFixed(1)} km away
                  </p>
                )}

                <div className="listing-foot">
                  <span className="meta">
                    {l.seller?.name}
                    {l.seller?.ratingCount > 0 &&
                      ` ⭐ ${l.seller.ratingAvg} (${l.seller.ratingCount})`}
                  </span>
                  {l.seller?._id !== user.id && (
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => requestListing(l._id)}
                    >
                      Request
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
