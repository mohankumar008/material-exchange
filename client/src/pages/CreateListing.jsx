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
        setLocMsg("Current location set aagiduchu");
      },
      () =>
        setLocMsg("Location kidaikkala. Lat/Lng ah neengale type pannunga."),
    );
  };

  

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    Array.from(files).forEach((f) => data.append("images", f));

    try {
      await api.post("/listings", data);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create listing");
    }
  };

  const select = (name, options) => (
    <select name={name} value={form[name]} onChange={handleChange}>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );

  return (
    <div style={{ maxWidth: 480, margin: "24px auto", padding: 16 }}>
      <h2>Add Listing</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <input
          name="title"
          placeholder="Title"
          value={form.title}
          onChange={handleChange}
          required
        />
        <textarea
          name="description"
          placeholder="Description"
          value={form.description}
          onChange={handleChange}
        />
        {select("category", CATEGORIES)}
        <div>
          <input
            name="quantity"
            type="number"
            min="1"
            value={form.quantity}
            onChange={handleChange}
            required
          />{" "}
          {select("unit", UNITS)}
        </div>
        {select("condition", CONDITIONS)}
        <input
          name="price"
          type="number"
          min="0"
          placeholder="Price (0 = free)"
          value={form.price}
          onChange={handleChange}
        />
        <input
          name="address"
          placeholder="Address / area"
          value={form.address}
          onChange={handleChange}
        />

        <fieldset style={{ display: "grid", gap: 8 }}>
          <legend>Location</legend>

          <button type="button" onClick={useMyLocation}>
            Use my current location
          </button>
          {locMsg && <small>{locMsg}</small>}

          <div style={{ display: "flex", gap: 8 }}>
            <input
              name="lat"
              type="number"
              step="any"
              placeholder="Latitude"
              value={form.lat}
              onChange={handleChange}
              required
            />
            <input
              name="lng"
              type="number"
              step="any"
              placeholder="Longitude"
              value={form.lng}
              onChange={handleChange}
              required
            />
          </div>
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
          <small>Map la click panni exact idam pick pannunga</small>
        </fieldset>

        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setFiles(e.target.files)}
        />
        <button type="submit">Create Listing</button>
      </form>
    </div>
  );
}
