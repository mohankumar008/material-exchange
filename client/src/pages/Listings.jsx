import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import ListingsMap from "../components/ListingsMap";
import Select from "../components/Select";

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

// "eq" is the default operator
const PRICE_OPS = [
  { value: "eq", label: "Equal to" },
  { value: "gt", label: "Greater than" },
  { value: "lt", label: "Less than" },
];

const REQUEST_LABELS = {
  pending: "Requested",
  accepted: "Accepted",
  rejected: "Rejected",
  picked_up: "Handed over",
  completed: "Completed",
};

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

export default function Listings() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [myReq, setMyReq] = useState({}); // { listingId: requestStatus }
  const [filters, setFilters] = useState({
    category: "",
    condition: "",
    maxKm: 50,
  });
  const [search, setSearch] = useState("");
  const [priceOp, setPriceOp] = useState("eq");
  const [priceValue, setPriceValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [debouncedPrice, setDebouncedPrice] = useState("");
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [view, setView] = useState("list");

  // Wait until the user stops typing before calling the API
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setDebouncedPrice(priceValue);
    }, 400);
    return () => clearTimeout(t);
  }, [search, priceValue]);

  const fetchListings = async () => {
    const params = {};
    if (filters.category) params.category = filters.category;
    if (filters.condition) params.condition = filters.condition;
    if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
    // Price filter applies only when an amount is entered
    if (debouncedPrice !== "") {
      params.priceOp = priceOp;
      params.price = debouncedPrice;
    }
    if (coords) {
      params.lat = coords.lat;
      params.lng = coords.lng;
      params.maxKm = filters.maxKm;
    }
    const { data } = await api.get("/listings", { params });
    setListings(data);
  };

  // Listings I have already requested (the button should show "Requested")
  const fetchMyRequests = async () => {
    try {
      const { data } = await api.get("/requests/mine");
      const map = {};
      data.forEach((r) => {
        if (r.listing?._id) map[r.listing._id] = r.status;
      });
      setMyReq(map);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, coords, debouncedSearch, debouncedPrice, priceOp]);

  useEffect(() => {
    fetchMyRequests();
  }, []);

  const handleChange = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });

  const useMyLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast("Location permission was denied", "error"),
    );
  };

  const requestListing = async (id) => {
    try {
      await api.post("/requests", { listingId: id, message: "Interested" });
      setMyReq((prev) => ({ ...prev, [id]: "pending" }));
      toast("Request sent! The seller will be notified.");
      fetchListings();
    } catch (err) {
      const msg = err.response?.data?.message || "Request failed";
      if (msg.includes("already requested")) {
        setMyReq((prev) => ({ ...prev, [id]: prev[id] || "pending" }));
      }
      toast(msg, "error");
    }
  };

  const requestButton = (l) => {
    if (l.seller?._id === user.id) return null;
    const status = myReq[l._id];
    if (status) {
      return (
        <button className="btn-requested btn-sm" disabled>
          {REQUEST_LABELS[status] || "Requested"}
        </button>
      );
    }
    return (
      <button
        className="btn-primary btn-sm"
        onClick={() => requestListing(l._id)}
      >
        Request
      </button>
    );
  };

  const clearPrice = () => {
    setPriceValue("");
    setPriceOp("eq");
  };

  const hasFilters =
    filters.category ||
    filters.condition ||
    debouncedSearch.trim() ||
    debouncedPrice !== "" ||
    coords;

  const openDetails = (id) => navigate(`/listings/${id}`);

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Available Materials</h2>
          <p>Leftover construction materials near you</p>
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
        <input
          className="search-input"
          type="search"
          placeholder="Search by title or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <Select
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
        </Select>

        <Select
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
        </Select>

        <div className="price-filter">
          <Select
            name="priceOp"
            value={priceOp}
            onChange={(e) => setPriceOp(e.target.value)}
          >
            {PRICE_OPS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          <input
            className="price-input"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Price (₹)"
            value={priceValue}
            onChange={(e) => setPriceValue(e.target.value)}
          />
          {priceValue !== "" && (
            <button className="btn-outline btn-sm" onClick={clearPrice}>
              Clear
            </button>
          )}
        </div>

        <span className="spacer" />

        {coords && (
          <>
            <Select name="maxKm" value={filters.maxKm} onChange={handleChange}>
              {[5, 10, 25, 50, 100].map((k) => (
                <option key={k} value={k}>
                  Within {k} km
                </option>
              ))}
            </Select>
            <button className="btn-outline" onClick={() => setCoords(null)}>
              Clear location
            </button>
          </>
        )}
        <button className="btn-primary" onClick={useMyLocation}>
          Near me
        </button>
      </div>

      {listings.length === 0 && (
        <div className="empty">
          {coords
            ? `No listings within ${filters.maxKm} km that match your filters. Increase the radius or click "Clear location".`
            : hasFilters
              ? "No listings match your search or filters."
              : "No listings found."}
        </div>
      )}

      {view === "map" ? (
        <ListingsMap
          listings={listings}
          userCoords={coords}
          onRequest={requestListing}
          currentUserId={user.id}
          requestStatus={myReq}
        />
      ) : (
        <div className="listing-grid">
          {listings.map((l) => (
            <div
              key={l._id}
              className="listing-card clickable"
              role="link"
              tabIndex={0}
              onClick={() => openDetails(l._id)}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && e.key === "Enter")
                  openDetails(l._id);
              }}
            >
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
                  {/* Clicking the button must not open the details page */}
                  <div onClick={(e) => e.stopPropagation()}>
                    {requestButton(l)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
