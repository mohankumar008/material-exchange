import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";

function RateForm({ requestId, onDone }) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    try {
      await api.post("/ratings", { requestId, stars, comment });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || "Rating failed");
    }
  };

  return (
    <div style={{ marginTop: 8 }}>
      <select value={stars} onChange={(e) => setStars(Number(e.target.value))}>
        {[5, 4, 3, 2, 1].map((s) => (
          <option key={s} value={s}>
            {"⭐".repeat(s)} ({s})
          </option>
        ))}
      </select>{" "}
      <input
        placeholder="Comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />{" "}
      <button onClick={submit}>Submit rating</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

const validTab = (t) => (t === "mine" || t === "received" ? t : null);

export default function Requests() {
  const [searchParams] = useSearchParams();
  const targetId = searchParams.get("id");
  const targetTab = validTab(searchParams.get("tab"));

  const [tab, setTab] = useState(targetTab || "received");
  const [mine, setMine] = useState([]);
  const [received, setReceived] = useState([]);
  const [rated, setRated] = useState([]); // rate panna request ids
  const [message, setMessage] = useState("");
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
      // notification link illama vandha, received empty + mine la data irundha mine tab
      if (first && !targetTab && r.data.length === 0 && m.data.length > 0) {
        setTab("mine");
      }
    } catch (err) {
      setMessage(err.response?.data?.message || "Requests load aagala");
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

  // pudhu notification click panna tab + highlight maaranum
  useEffect(() => {
    if (targetTab) setTab(targetTab);
    setHighlightId(targetId);
  }, [targetTab, targetId]);

  // highlight irukkum pothu, vera edhavathu idathula click panna highlight poidum
  useEffect(() => {
    if (!highlightId) return;

    const clear = (e) => {
      // notification bell click ah ignore pannu
      if (e.target.closest && e.target.closest("[data-notif]")) return;
      setHighlightId(null);
    };

    // notification click ah vandha same click ah catch pannaama irukka, konjam delay
    const timer = setTimeout(
      () => document.addEventListener("click", clear),
      0,
    );
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", clear);
    };
  }, [highlightId]);

  // antha card ku scroll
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
      setMessage("Updated");
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || "Action failed");
    }
  };

  const list = tab === "received" ? received : mine;

  return (
    <div style={{ padding: 24 }}>
      <h2>Requests</h2>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          onClick={() => setTab("received")}
          disabled={tab === "received"}
        >
          Received ({received.length})
        </button>
        <button onClick={() => setTab("mine")} disabled={tab === "mine"}>
          My Requests ({mine.length})
        </button>
      </div>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {list.length === 0 && <p>Requests edhuvum illa.</p>}

      <div style={{ display: "grid", gap: 12 }}>
        {list.map((r) => {
          const highlighted = r._id === highlightId;
          return (
            <div
              key={r._id}
              id={`req-${r._id}`}
              style={{
                border: highlighted ? "2px solid #2563eb" : "1px solid #ccc",
                background: highlighted ? "#eef6ff" : "transparent",
                borderRadius: 8,
                padding: 12,
                transition: "background 0.3s, border 0.3s",
              }}
            >
              <h3>{r.listing?.title}</h3>
              <p>
                Status: <strong>{r.status}</strong>
              </p>
              <p>Message: {r.message}</p>

              {tab === "received" ? (
                <>
                  <p>
                    Buyer: {r.buyer?.name}{" "}
                    {r.buyer?.phone && `(${r.buyer.phone})`}
                  </p>
                  {r.status === "pending" && (
                    <>
                      <button onClick={() => act(r._id, "accept")}>
                        Accept
                      </button>{" "}
                      <button onClick={() => act(r._id, "reject")}>
                        Reject
                      </button>
                    </>
                  )}
                  {r.status === "accepted" && (
                    <button onClick={() => act(r._id, "pickup")}>
                      Mark picked up
                    </button>
                  )}
                  {r.status === "picked_up" && (
                    <button onClick={() => act(r._id, "complete")}>
                      Mark completed
                    </button>
                  )}
                </>
              ) : (
                <p>
                  Seller: {r.seller?.name}{" "}
                  {r.seller?.phone && `(${r.seller.phone})`}
                </p>
              )}

              {r.status === "completed" &&
                (rated.includes(r._id) ? (
                  <p>✅ Neenga already rate pannitteenga</p>
                ) : (
                  <RateForm requestId={r._id} onDone={load} />
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
