import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LocationPicker from "../components/LocationPicker";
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

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

export default function EditListing() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [existing, setExisting] = useState([]); // current photo URLs
  const [removeImages, setRemoveImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [blocked, setBlocked] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/listings/${id}`)
      .then(({ data }) => {
        if (data.seller?._id !== user.id) {
          setBlocked("You can only edit your own listings.");
          return;
        }
        if (data.status !== "available") {
          setBlocked("Only available listings can be edited.");
          return;
        }
        setExisting(data.images);
        setForm({
          title: data.title,
          description: data.description || "",
          category: data.category,
          quantity: data.quantity,
          unit: data.unit,
          condition: data.condition,
          price: data.price,
          address: data.address || "",
          lat: data.location.coordinates[1],
          lng: data.location.coordinates[0],
        });
      })
      .catch(() => setBlocked("Listing not found."));
  }, [id, user.id]);

  if (blocked) return <div className="empty">{blocked}</div>;
  if (!form) return <div className="empty">Loading...</div>;

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const toggleRemove = (url) =>
    setRemoveImages((r) =>
      r.includes(url) ? r.filter((x) => x !== url) : [...r, url],
    );

  const keptCount = existing.length - removeImages.length;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (keptCount + files.length > 5) {
      toast("A listing can have at most 5 photos", "error");
      return;
    }

    setSubmitting(true);
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    removeImages.forEach((u) => data.append("removeImages", u));
    Array.from(files).forEach((f) => data.append("images", f));

    try {
      await api.put(`/listings/${id}`, data);
      toast("Listing updated");
      navigate("/my-listings");
    } catch (err) {
      toast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Edit Listing</h2>
          <p>Update the details, photos or pickup location</p>
        </div>
      </div>

      <div className="card form-card">
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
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
              value={form.address}
              onChange={handleChange}
            />
          </div>

          <fieldset>
            <legend>Pickup location</legend>
            <div className="form-row">
              <div className="field">
                <label htmlFor="lat">Latitude</label>
                <input
                  id="lat"
                  name="lat"
                  type="number"
                  step="any"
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
              Click on the map to move the pin, or type the coordinates.
            </span>
          </fieldset>

          <div className="field">
            <label>Photos (max 5)</label>
            {existing.length > 0 && (
              <div className="photo-grid">
                {existing.map((url) => {
                  const removing = removeImages.includes(url);
                  return (
                    <div
                      key={url}
                      className={"photo-item" + (removing ? " removing" : "")}
                    >
                      <img src={imgSrc(url)} alt="" />
                      <button
                        type="button"
                        className={
                          "btn-sm " + (removing ? "btn-outline" : "btn-danger")
                        }
                        onClick={() => toggleRemove(url)}
                      >
                        {removing ? "Undo" : "Remove"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(e.target.files)}
            />
            <span className="hint">
              {keptCount} existing + {files.length} new ={" "}
              {keptCount + files.length} of 5
            </span>
          </div>

          <button
            type="submit"
            className="btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
