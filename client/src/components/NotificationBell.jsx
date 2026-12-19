import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      // network fail aana silent ah ignore
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 15000); // 15 second ku oru thadava
    return () => clearInterval(id);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      await api.patch("/notifications/read-all");
      setUnread(0);
    }
  };

  const go = (link) => {
    setOpen(false);
    navigate(link);
  };

  return (
    <div style={{ position: "relative" }} data-notif>
      <button onClick={toggle}>
        🔔 {unread > 0 && <strong>({unread})</strong>}
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 36,
            width: 320,
            maxHeight: 360,
            overflowY: "auto",
            background: "white",
            color: "black",
            border: "1px solid #ccc",
            borderRadius: 8,
            padding: 8,
            zIndex: 1000,
          }}
        >
          {items.length === 0 && <p>Notifications edhuvum illa.</p>}
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => go(n.link)}
              style={{
                padding: 8,
                cursor: "pointer",
                borderBottom: "1px solid #eee",
                background: n.read ? "white" : "#eef6ff",
              }}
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
