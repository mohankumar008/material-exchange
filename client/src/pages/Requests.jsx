import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import { useToast } from "../context/ToastContext";
import Select from "../components/Select";

const ACTION_MESSAGES = {
  accept: "Request accepted",
  reject: "Request rejected",
  pickup: "Marked as handed over. Waiting for the buyer to confirm.",
  complete: "Receipt confirmed. Exchange completed!",
};

// Friendlier label for the request status badge
const STATUS_LABELS = {
  pending: "pending",
  accepted: "accepted",
  rejected: "rejected",
  picked_up: "handed over",
  completed: "completed",
};

function RateForm({ requestId, onDone }) {
  const toast = useToast();
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");

  const submit = async () => {
    try {
      await api.post("/ratings", { requestId, stars, comment });
      toast("Rating submitted. Thank you!");
      onDone();
    } catch (err) {
      toast(err.response?.data?.message || "Rating failed", "error");
    }
  };

  return (
    <div className="rate-box">
      <Select value={stars} onChange={(e) => setStars(Number(e.target.value))}>
        {[5, 4, 3, 2, 1].map((s) => (
          <option key={s} value={s}>
            {"⭐".repeat(s)} ({s})
          </option>
        ))}
      </Select>
      <input
        placeholder="Comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        style={{ flex: 1, minWidth: 160 }}
      />
      <button className="btn-primary btn-sm" onClick={submit}>
        Submit rating
      </button>
    </div>
  );
}

const validTab = (t) => (t === "mine" || t === "received" ? t : null);

export default function Requests() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const targetId = searchParams.get("id");
  const targetTab = validTab(searchParams.get("tab"));

  const [tab, setTab] = useState(targetTab || "received");
  const [mine, setMine] = useState([]);
  const [received, setReceived] = useState([]);
  const [rated, setRated] = useState([]); // IDs of requests I have already rated
  const [highlightId, setHighlightId] = useState(targetId);
  const scrolledFor = useRef(null);

  const load = async (first = false) => {
    try {
      const [m, r] = await Promise.all([
        api.get("/requests/mine"),
        api.get("/requests/received"),
      ]);
      setMine(m.data);
      setReceived(r.data);
      // If there is no notification link and Received is empty, open My Requests
      if (first && !targetTab && r.data.length === 0 && m.data.length > 0) {
        setTab("mine");
      }
    } catch (err) {
      toast(err.response?.data?.message || "Failed to load requests", "error");
    }

    try {
      const rt = await api.get("/ratings/mine");
      setRated(rt.data.map((x) => x.request));
    } catch {
      setRated([]);
    }
  };

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When a new notification link is clicked, switch tab and highlight
  useEffect(() => {
    if (targetTab) setTab(targetTab);
    setHighlightId(targetId);
  }, [targetTab, targetId]);

  // Clear the highlight when the user clicks anywhere else on the page
  useEffect(() => {
    if (!highlightId) return;

    const clear = (e) => {
      // Ignore clicks on the notification bell
      if (e.target.closest && e.target.closest("[data-notif]")) return;
      setHighlightId(null);
    };

    // Small delay so the click that opened this page doesn't clear it immediately
    const timer = setTimeout(
      () => document.addEventListener("click", clear),
      0,
    );
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", clear);
    };
  }, [highlightId]);

  // Scroll to the target card
  useEffect(() => {
    if (!targetId || scrolledFor.current === targetId + tab) return;
    const el = document.getElementById(`req-${targetId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      scrolledFor.current = targetId + tab;
    }
  }, [targetId, tab, mine, received]);

  const act = async (id, action) => {
    try {
      await api.patch(`/requests/${id}/${action}`);
      toast(ACTION_MESSAGES[action] || "Updated");
      load();
    } catch (err) {
      toast(err.response?.data?.message || "Action failed", "error");
    }
  };

  const list = tab === "received" ? received : mine;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Requests</h2>
          <p>Requests you sent and received</p>
        </div>
      </div>

      <div className="tabs">
        <button
          className="tab"
          onClick={() => setTab("received")}
          disabled={tab === "received"}
        >
          Received ({received.length})
        </button>
        <button
          className="tab"
          onClick={() => setTab("mine")}
          disabled={tab === "mine"}
        >
          My Requests ({mine.length})
        </button>
      </div>

      {list.length === 0 && <div className="empty">No requests yet.</div>}

      <div className="request-list">
        {list.map((r) => (
          <div
            key={r._id}
            id={`req-${r._id}`}
            className={
              "card request-card" + (r._id === highlightId ? " highlight" : "")
            }
          >
            <div className="request-top">
              <h3>{r.listing?.title}</h3>
              <span className={"badge badge-" + r.status}>
                {STATUS_LABELS[r.status] || r.status}
              </span>
            </div>

            <p className="meta">Message: {r.message}</p>

            {tab === "received" ? (
              <>
                <p className="meta">
                  Buyer: {r.buyer?.name}{" "}
                  {r.buyer?.phone && `(${r.buyer.phone})`}
                </p>

                {r.status === "pending" && (
                  <div className="actions">
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => act(r._id, "accept")}
                    >
                      Accept
                    </button>
                    <button
                      className="btn-danger btn-sm"
                      onClick={() => act(r._id, "reject")}
                    >
                      Reject
                    </button>
                  </div>
                )}

                {r.status === "accepted" && (
                  <>
                    <p className="hint" style={{ marginTop: 8 }}>
                      Once the buyer has collected the material, mark it as
                      handed over.
                    </p>
                    <div className="actions">
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => act(r._id, "pickup")}
                      >
                        Mark handed over
                      </button>
                    </div>
                  </>
                )}

                {r.status === "picked_up" && (
                  <p className="hint" style={{ marginTop: 8 }}>
                    Waiting for the buyer to confirm that they received it.
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="meta">
                  Seller: {r.seller?.name}{" "}
                  {r.seller?.phone && `(${r.seller.phone})`}
                </p>

                {r.status === "accepted" && (
                  <p className="hint" style={{ marginTop: 8 }}>
                    Accepted. Contact the seller to collect the material.
                  </p>
                )}

                {r.status === "picked_up" && (
                  <>
                    <p className="hint" style={{ marginTop: 8 }}>
                      The seller says the material was handed over to you.
                    </p>
                    <div className="actions">
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => act(r._id, "complete")}
                      >
                        Confirm received
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {r.status === "completed" &&
              (rated.includes(r._id) ? (
                <p className="meta" style={{ marginTop: 10 }}>
                  ✅ You have already rated this exchange
                </p>
              ) : (
                <RateForm requestId={r._id} onDone={load} />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
