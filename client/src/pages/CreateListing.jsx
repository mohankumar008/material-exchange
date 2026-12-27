import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import LocationPicker from "../components/LocationPicker";
import { resizeImage } from "../utils/resizeImage";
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
  const [suggestion, setSuggestion] = useState(null); // { category, title, confidence }
  const [suggesting, setSuggesting] = useState(false);
  const [aiNote, setAiNote] = useState("");

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const useMyLocation = () => {
    setLocMsg("Getting your location...");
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
            ? `Approximate location (±${acc} m). Click on the map to correct it.`
            : `Current location set (±${acc} m)`,
        );
      },
      () =>
        setLocMsg(
          "Couldn't get your location. Click on the map or type the coordinates.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Ask the AI about the first photo. If it fails, the user just fills the form manually
  const handleFiles = async (e) => {
    const selected = e.target.files;
    setFiles(selected);
    setSuggestion(null);
    setAiNote("");
    if (!selected.length) return;

    setSuggesting(true);
    try {
      // Only the copy sent to the AI is shrunk; the original photos are uploaded as they are
      const small = await resizeImage(selected[0]);
      const data = new FormData();
      data.append("image", small, "photo.jpg");
      const res = await api.post("/ai/suggest-category", data);
      setSuggestion(res.data);
    } catch {
      setSuggestion(null);
      setAiNote(
        "AI suggestions are busy right now. Please choose the category manually.",
      );
    } finally {
      setSuggesting(false);
    }
  };

  const applySuggestion = () => {
    setForm((f) => ({
      ...f,
      category: suggestion.category,
      title: f.title.trim() ? f.title : suggestion.title || f.title,
    }));
    setSuggestion(null);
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
          <p>Post your leftover material as a listing</p>
        </div>
      </div>

      <div className="card form-card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="images">Photos (max 5)</label>
            <input
              id="images"
              type="file"
              accept="image/*"
              multiple
              onChange={handleFiles}
            />
            {files.length > 0 && (
              <span className="hint">{files.length} photo(s) selected</span>
            )}

            {suggesting && (
              <div className="ai-suggest">Analysing your photo...</div>
            )}
            {suggestion && (
              <div className="ai-suggest">
                <span>
                  ✨ AI suggests <strong>{suggestion.category}</strong>
                  {suggestion.title && <> — &quot;{suggestion.title}&quot;</>}
                  <small> ({suggestion.confidence} confidence)</small>
                </span>
                <span className="actions" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={applySuggestion}
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => setSuggestion(null)}
                  >
                    Dismiss
                  </button>
                </span>
              </div>
            )}
            {aiNote && <span className="hint">{aiNote}</span>}
          </div>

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
              <Select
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
              </Select>
            </div>
            <div className="field">
              <label htmlFor="condition">Condition</label>
              <Select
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
              </Select>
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
              <Select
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
              </Select>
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
            <span className="hint">Enter 0 to list it as &quot;Free&quot;</span>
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
              Click on the map to pick the exact spot, or type the latitude and
              longitude.
            </span>
          </fieldset>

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
