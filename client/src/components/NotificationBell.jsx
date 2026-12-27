import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const wrapRef = useRef(null);

  const load = async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      // Ignore network errors silently
    }
  };

  useEffect(() => {
    load();
    // Don't refresh while the panel is open, so the list doesn't change under the user
    const id = setInterval(() => {
      if (!open) load();
    }, 15000);
    return () => clearInterval(id);
  }, [open]);

  const closePanel = () => {
    setOpen(false);
    setItems([]); // Read notifications disappear from the list
  };

  // While the panel is open: a tap/click anywhere outside it, or the Escape key, closes it
  useEffect(() => {
    if (!open) return;

    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setItems([]);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setItems([]);
      }
    };

    // pointerdown covers mouse, touch and pen
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = async () => {
    if (open) {
      closePanel();
      return;
    }
    await load(); // Fetch the latest unread notifications
    setOpen(true);
    try {
      await api.patch("/notifications/read-all");
      setUnread(0);
    } catch {
      // ignore
    }
  };

  const go = (link) => {
    closePanel();
    navigate(link);
  };

  return (
    <div className="notif-wrap" data-notif ref={wrapRef}>
      <button className="notif-btn" onClick={toggle} aria-label="Notifications">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="notif-badge">{unread}</span>}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-head">Notifications</div>
          {items.length === 0 && (
            <div className="notif-empty">No new notifications.</div>
          )}
          {items.map((n) => (
            <div
              key={n._id}
              className="notif-item unread"
              onClick={() => go(n.link)}
            >
              <div>{n.message}</div>
              <small>{new Date(n.createdAt).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
