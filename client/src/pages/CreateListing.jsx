import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import LocationPicker from "../components/LocationPicker";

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
const UNITS = ["pcs", "kg", "bags", "boxes", "litres", "sq.ft"];
const CONDITIONS = ["new", "like-new", "used"];

export default function CreateListing() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "tiles",
    quantity: 1,
    unit: "pcs",
    condition: "like-new",
    price: 0,
    address: "",
    lat: "",
    lng: "",
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [locMsg, setLocMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const useMyLocation = () => {
    setLocMsg("Location edukkuren...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        const acc = Math.round(pos.coords.accuracy);
        setLocMsg(
          acc > 1000
            ? `Approximate location (±${acc} m). Map la click panni sari pannunga.`
            : `Current location set aagiduchu (±${acc} m)`,
        );
      },
      () =>
        setLocMsg(
          "Location kidaikkala. Map la click pannunga or type pannunga.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    Array.from(files).forEach((f) => data.append("images", f));

    try {
      await api.post("/listings", data);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create listing");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Add Listing</h2>
          <p>Unga leftover material ah oru listing ah post pannunga</p>
        </div>
      </div>

      <div className="card form-card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
              placeholder="e.g. Floor tiles leftover"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              rows={3}
              placeholder="Size, brand, condition details..."
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {CATEGORIES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="condition">Condition</label>
              <select
                id="condition"
                name="condition"
                value={form.condition}
                onChange={handleChange}
              >
                {CONDITIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="quantity">Quantity</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="1"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="unit">Unit</label>
              <select
                id="unit"
                name="unit"
                value={form.unit}
                onChange={handleChange}
              >
                {UNITS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="price">Price (₹)</label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              value={form.price}
              onChange={handleChange}
            />
            <span className="hint">0 kuduthaa "Free" nu kaattum</span>
          </div>

          <div className="field">
            <label htmlFor="address">Address / area</label>
            <input
              id="address"
              name="address"
              placeholder="e.g. Anna Nagar, Chennai"
              value={form.address}
              onChange={handleChange}
            />
          </div>

          <fieldset>
            <legend>Pickup location</legend>

            <div className="actions" style={{ marginTop: 0, marginBottom: 12 }}>
              <button
                type="button"
                className="btn-outline"
                onClick={useMyLocation}
              >
                Use my current location
              </button>
            </div>
            {locMsg && (
              <p className="hint" style={{ marginBottom: 10 }}>
                {locMsg}
              </p>
            )}

            <div className="form-row">
              <div className="field">
                <label htmlFor="lat">Latitude</label>
                <input
                  id="lat"
                  name="lat"
                  type="number"
                  step="any"
                  placeholder="13.0827"
                  value={form.lat}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="lng">Longitude</label>
                <input
                  id="lng"
                  name="lng"
                  type="number"
                  step="any"
                  placeholder="80.2707"
                  value={form.lng}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="map-wrap">
              <LocationPicker
                lat={form.lat === "" ? null : Number(form.lat)}
                lng={form.lng === "" ? null : Number(form.lng)}
                onPick={(lat, lng) =>
                  setForm((f) => ({
                    ...f,
                    lat: lat.toFixed(6),
                    lng: lng.toFixed(6),
                  }))
                }
              />
            </div>
            <span className="hint">
              Map la click panni exact idam pick pannalaam, or lat/lng ah type
              pannalaam.
            </span>
          </fieldset>

          <div className="field">
            <label htmlFor="images">Photos (max 5)</label>
            <input
              id="images"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(e.target.files)}
            />
            {files.length > 0 && (
              <span className="hint">
                {files.length} photo(s) select aagiduchu
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? "Creating..." : "Create Listing"}
          </button>
        </form>
      </div>
    </div>
  );
}
