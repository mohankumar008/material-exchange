import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LocationView from "../components/LocationView";

const REQUEST_LABELS = {
  pending: "Requested",
  accepted: "Accepted",
  rejected: "Rejected",
  picked_up: "Handed over",
  completed: "Completed",
};

const imgSrc = (path) =>
  path.startsWith("http") ? path : import.meta.env.VITE_API_URL + path;

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reqStatus, setReqStatus] = useState(null); // my request status for this listing
  const [active, setActive] = useState(0); // selected photo
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setListing(null);
    setNotFound(false);
    setActive(0);

    api
      .get(`/listings/${id}`)
      .then(({ data }) => setListing(data))
      .catch(() => setNotFound(true));

    api
      .get("/requests/mine")
      .then(({ data }) => {
        const mine = data.find((r) => r.listing?._id === id);
        setReqStatus(mine ? mine.status : null);
      })
      .catch(() => {});
  }, [id]);

  const sendRequest = async () => {
    setSending(true);
    try {
      await api.post("/requests", {
        listingId: id,
        message: message.trim() || "Interested",
      });
      setReqStatus("pending");
      toast("Request sent! The seller will be notified.");
    } catch (err) {
      const msg = err.response?.data?.message || "Request failed";
      if (msg.includes("already requested"))
        setReqStatus((s) => s || "pending");
      toast(msg, "error");
    } finally {
      setSending(false);
    }
  };

  if (notFound)
    return (
      <div>
        <div className="empty">
          This listing doesn&apos;t exist or was removed.
        </div>
        <p style={{ marginTop: 14 }}>
          <Link to="/">
            <button className="btn-outline">← Back to listings</button>
          </Link>
        </p>
      </div>
    );
  if (!listing) return <div className="empty">Loading...</div>;

  const isOwner = listing.seller?._id === user.id;
  const canRequest = ["available", "requested"].includes(listing.status);
  const [lng, lat] = listing.location.coordinates;

  return (
    <div>
      <button
        className="btn-outline btn-sm"
        style={{ marginBottom: 14 }}
        onClick={() => navigate(-1)}
      >
        ← Back
      </button>

      <div className="detail-grid">
        {/* Photos */}
        <div>
          {listing.images.length > 0 ? (
            <>
              <img
                className="gallery-main"
                src={imgSrc(listing.images[active])}
                alt={listing.title}
              />
              {listing.images.length > 1 && (
                <div className="gallery-thumbs">
                  {listing.images.map((url, i) => (
                    <button
                      key={url}
                      type="button"
                      className={
                        "gallery-thumb" + (i === active ? " active" : "")
                      }
                      onClick={() => setActive(i)}
                      aria-label={`Photo ${i + 1}`}
                    >
                      <img src={imgSrc(url)} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="gallery-empty">No photos</div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="tags" style={{ marginBottom: 8 }}>
            <span className="tag">{listing.category}</span>
            <span className="tag">{listing.condition}</span>
            <span className={"badge badge-" + listing.status}>
              {listing.status.replace("_", " ")}
            </span>
          </div>

          <h2>{listing.title}</h2>
          <p className="price detail-price">
            {listing.price === 0 ? "Free" : `₹${listing.price}`}
          </p>

          <div className="info-grid">
            <div className="info-item">
              <div className="k">Quantity</div>
              <div className="v">
                {listing.quantity} {listing.unit}
              </div>
            </div>
            <div className="info-item">
              <div className="k">Condition</div>
              <div className="v" style={{ textTransform: "capitalize" }}>
                {listing.condition}
              </div>
            </div>
            <div className="info-item">
              <div className="k">Category</div>
              <div className="v" style={{ textTransform: "capitalize" }}>
                {listing.category}
              </div>
            </div>
            <div className="info-item">
              <div className="k">Posted on</div>
              <div className="v">
                {new Date(listing.createdAt).toLocaleDateString()}
              </div>
            </div>
            <div className="info-item" style={{ gridColumn: "1 / -1" }}>
              <div className="k">Pickup area</div>
              <div className="v">{listing.address || "Not specified"}</div>
            </div>
          </div>

          <h3>Description</h3>
          <p className="desc-full">
            {listing.description || "The seller didn't add a description."}
          </p>

          <div className="card seller-box">
            <div className="k">Seller</div>
            <div className="v">
              {listing.seller?.name}
              {listing.seller?.ratingCount > 0 && (
                <span className="meta">
                  {" "}
                  ⭐ {listing.seller.ratingAvg} ({listing.seller.ratingCount}{" "}
                  {listing.seller.ratingCount === 1 ? "rating" : "ratings"})
                </span>
              )}
            </div>
            <p className="hint" style={{ marginTop: 4 }}>
              Contact details are shared on the Requests page once the seller
              accepts your request.
            </p>
          </div>

          {/* Request / owner actions */}
          {isOwner ? (
            <div className="card" style={{ marginTop: 14 }}>
              <p className="meta">This is your listing.</p>
              {listing.status === "available" && (
                <div className="actions">
                  <Link to={`/listings/${listing._id}/edit`}>
                    <button className="btn-sm">Edit listing</button>
                  </Link>
                </div>
              )}
            </div>
          ) : reqStatus ? (
            <div className="card" style={{ marginTop: 14 }}>
              <button className="btn-requested btn-block" disabled>
                {REQUEST_LABELS[reqStatus] || "Requested"}
              </button>
              <p className="hint" style={{ marginTop: 8 }}>
                Track this on the{" "}
                <Link to={`/requests?tab=mine`}>Requests</Link> page.
              </p>
            </div>
          ) : canRequest ? (
            <div className="card" style={{ marginTop: 14 }}>
              <div className="field">
                <label htmlFor="msg">Message to the seller (optional)</label>
                <textarea
                  id="msg"
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. I can pick it up on Saturday evening"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <button
                className="btn-primary btn-block"
                onClick={sendRequest}
                disabled={sending}
              >
                {sending ? "Sending..." : "Request this material"}
              </button>
            </div>
          ) : (
            <div className="empty" style={{ marginTop: 14 }}>
              This material is no longer available.
            </div>
          )}
        </div>
      </div>

      {/* Location */}
      <h3 style={{ marginTop: 28 }}>Location</h3>
      <div className="map-wrap">
        <LocationView lat={lat} lng={lng} />
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps ↗
        </a>
      </p>
    </div>
  );
}
