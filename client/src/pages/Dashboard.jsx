import { useEffect, useState } from "react";
import api from "../api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/listings/stats/me").then(({ data }) => setStats(data));
  }, []);

  if (!stats) return <p style={{ padding: 24 }}>Loading...</p>;

  const count = (status) =>
    stats.byStatus.find((s) => s._id === status)?.count || 0;

  return (
    <div style={{ padding: 24 }}>
      <h2>My Impact</h2>

      <div
        style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 }}
      >
        <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16 }}>
          <h3>{stats.totalListings}</h3>
          <p>Total listings</p>
        </div>
        <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16 }}>
          <h3>{count("available") + count("requested")}</h3>
          <p>Active</p>
        </div>
        <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16 }}>
          <h3>{count("completed")}</h3>
          <p>Completed exchanges</p>
        </div>
      </div>

      <h3>Material diverted from waste</h3>
      {stats.diverted.length === 0 ? (
        <p>Innum exchange complete aagala.</p>
      ) : (
        <ul>
          {stats.diverted.map((d) => (
            <li key={d._id}>
              <strong>{d.total}</strong> {d._id} ({d.listings} listings)
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
