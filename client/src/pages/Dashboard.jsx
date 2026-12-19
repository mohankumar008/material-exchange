import { useEffect, useState } from "react";
import api from "../api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/listings/stats/me").then(({ data }) => setStats(data));
  }, []);

  if (!stats) return <div className="empty">Loading...</div>;

  const count = (status) =>
    stats.byStatus.find((s) => s._id === status)?.count || 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>My Impact</h2>
          <p>Neenga landfill ku pogaama reuse panna materials</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat">
          <div className="num">{stats.totalListings}</div>
          <div className="label">Total listings</div>
        </div>
        <div className="stat">
          <div className="num">{count("available") + count("requested")}</div>
          <div className="label">Active listings</div>
        </div>
        <div className="stat">
          <div className="num">{count("completed")}</div>
          <div className="label">Completed exchanges</div>
        </div>
      </div>

      <div className="card">
        <h3>Material diverted from waste</h3>
        {stats.diverted.length === 0 ? (
          <p className="meta">Innum exchange complete aagala.</p>
        ) : (
          <ul className="diverted-list">
            {stats.diverted.map((d) => (
              <li key={d._id}>
                <span className="diverted-num">{d.total}</span>
                <span>
                  {d._id}
                  <small> · {d.listings} listing(s)</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
