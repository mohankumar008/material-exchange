import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useToast } from "../context/ToastContext";

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

export default function MyListings() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/listings/mine");
      setItems(data);
    } catch {
      toast("Failed to load your listings", "error");
      setItems([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remove = async (id) => {
    try {
      await api.delete(`/listings/${id}`);
      toast("Listing deleted");
      setConfirmId(null);
      load();
    } catch (err) {
      toast(err.response?.data?.message || "Delete failed", "error");
      setConfirmId(null);
    }
  };

  if (!items) return <div className="empty">Loading...</div>;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>My Listings</h2>
          <p>Edit or remove the materials you have posted</p>
        </div>
        <Link to="/create">
          <button className="btn-primary">Add Listing</button>
        </Link>
      </div>

      {items.length === 0 && (
        <div className="empty">You haven&apos;t posted any listings yet.</div>
      )}

      <div className="my-list">
        {items.map((l) => (
          <div key={l._id} className="card my-row">
            {l.images[0] ? (
              <img className="thumb" src={imgSrc(l.images[0])} alt={l.title} />
            ) : (
              <div className="thumb thumb-empty">No image</div>
            )}

            <div className="my-info">
              <div className="request-top">
                <h3>{l.title}</h3>
                <span className={"badge badge-" + l.status}>
                  {l.status.replace("_", " ")}
                </span>
              </div>
              <p className="meta">
                {l.category} · {l.condition} · {l.quantity} {l.unit} ·{" "}
                {l.price === 0 ? "Free" : `₹${l.price}`}
              </p>
              <p className="meta">{l.address}</p>

              {l.status === "available" ? (
                <div className="actions">
                  <Link to={`/listings/${l._id}/edit`}>
                    <button className="btn-sm">Edit</button>
                  </Link>
                  {confirmId === l._id ? (
                    <>
                      <button
                        className="btn-danger btn-sm"
                        onClick={() => remove(l._id)}
                      >
                        Yes, delete
                      </button>
                      <button
                        className="btn-outline btn-sm"
                        onClick={() => setConfirmId(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn-danger btn-sm"
                      onClick={() => setConfirmId(l._id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              ) : (
                <p className="hint" style={{ marginTop: 8 }}>
                  {l.status === "requested"
                    ? "Has pending requests. Handle them on the Requests page before editing."
                    : "Locked while the exchange is in progress or completed."}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
