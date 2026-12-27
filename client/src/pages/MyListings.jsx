import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useToast } from "../context/ToastContext";

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

const VIEWS = {
  current: {
    title: "My Listings",
    subtitle: "Your active listings. Completed exchanges move to Sold",
  },
  sold: {
    title: "Sold Products",
    subtitle: "Materials you handed over in completed exchanges",
  },
  bought: {
    title: "Bought Products",
    subtitle: "Materials you received in completed exchanges",
  },
};

// Completed exchanges: type "sold" shows the buyer, type "bought" shows the seller
function HistoryList({ rows, type }) {
  if (rows.length === 0) {
    return (
      <div className="empty">
        {type === "sold"
          ? "You haven't sold anything yet. Completed exchanges appear here."
          : "You haven't bought anything yet. Completed exchanges appear here."}
      </div>
    );
  }

  return (
    <div className="my-list">
      {rows.map((r) => {
        const l = r.listing;
        const other = type === "sold" ? r.buyer : r.seller;
        return (
          <div key={r._id} className="card my-row">
            {l?.images?.[0] ? (
              <img className="thumb" src={imgSrc(l.images[0])} alt={l.title} />
            ) : (
              <div className="thumb thumb-empty">No image</div>
            )}

            <div className="my-info">
              <div className="request-top">
                <h3>{l?.title || "Listing removed"}</h3>
                <span className="badge badge-completed">completed</span>
              </div>

              {l && (
                <p className="meta">
                  {l.category} · {l.condition} · {l.quantity} {l.unit} ·{" "}
                  {l.price === 0 ? "Free" : `₹${l.price}`}
                </p>
              )}
              <p className="meta">
                {type === "sold" ? "Sold to" : "Bought from"}: {other?.name}{" "}
                {other?.phone && `(${other.phone})`}
              </p>
              <p className="meta">
                Completed on {new Date(r.updatedAt).toLocaleDateString()}
              </p>

              <div className="actions">
                <Link
                  to={`/requests?tab=${type === "sold" ? "received" : "mine"}&id=${r._id}`}
                >
                  <button className="btn-outline btn-sm">View request</button>
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MyListings() {
  const toast = useToast();
  const [view, setView] = useState("current"); // current | sold | bought
  const [items, setItems] = useState(null);
  const [sold, setSold] = useState(null);
  const [bought, setBought] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const loadCurrent = async () => {
    try {
      const { data } = await api.get("/listings/mine");
      setItems(data);
    } catch {
      toast("Failed to load your listings", "error");
      setItems([]);
    }
  };

  const loadHistory = async () => {
    try {
      const [s, b] = await Promise.all([
        api.get("/history/sold"),
        api.get("/history/bought"),
      ]);
      setSold(s.data);
      setBought(b.data);
    } catch {
      toast("Failed to load your sold and bought products", "error");
      setSold([]);
      setBought([]);
    }
  };

  useEffect(() => {
    loadCurrent();
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remove = async (id) => {
    try {
      await api.delete(`/listings/${id}`);
      toast("Listing deleted");
      setConfirmId(null);
      loadCurrent();
    } catch (err) {
      toast(err.response?.data?.message || "Delete failed", "error");
      setConfirmId(null);
    }
  };

  // Clicking the active button again goes back to the current listings
  const toggle = (v) => setView((cur) => (cur === v ? "current" : v));

  const count = (list) => (list ? ` (${list.length})` : "");

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>{VIEWS[view].title}</h2>
          <p>{VIEWS[view].subtitle}</p>
        </div>

        <div className="head-actions">
          <button
            className={"toggle-btn" + (view === "sold" ? " active" : "")}
            onClick={() => toggle("sold")}
          >
            Sold{count(sold)}
          </button>
          <button
            className={"toggle-btn" + (view === "bought" ? " active" : "")}
            onClick={() => toggle("bought")}
          >
            Bought{count(bought)}
          </button>
          <Link to="/create">
            <button className="btn-primary">Add Listing</button>
          </Link>
        </div>
      </div>

      {view !== "current" && (
        <button
          className="btn-outline btn-sm"
          style={{ marginBottom: 14 }}
          onClick={() => setView("current")}
        >
          ← Back to my listings
        </button>
      )}

      {view === "sold" &&
        (sold ? (
          <HistoryList rows={sold} type="sold" />
        ) : (
          <div className="empty">Loading...</div>
        ))}

      {view === "bought" &&
        (bought ? (
          <HistoryList rows={bought} type="bought" />
        ) : (
          <div className="empty">Loading...</div>
        ))}

      {view === "current" &&
        (!items ? (
          <div className="empty">Loading...</div>
        ) : (
          <>
            {items.length === 0 && (
              <div className="empty">
                You have no active listings. Click Add Listing to post one.
              </div>
            )}

            <div className="my-list">
              {items.map((l) => (
                <div key={l._id} className="card my-row">
                  {l.images[0] ? (
                    <img
                      className="thumb"
                      src={imgSrc(l.images[0])}
                      alt={l.title}
                    />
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
                          : "Locked while the exchange is in progress."}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ))}
    </div>
  );
}
