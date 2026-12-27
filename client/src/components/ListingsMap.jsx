import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { pinIcon } from "../mapIcon";

const REQUEST_LABELS = {
  pending: "Requested",
  accepted: "Accepted",
  rejected: "Rejected",
  picked_up: "Handed over",
  completed: "Completed",
};

// Zoom the map so that all markers are visible
function FitBounds({ points }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");

  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);

  return null;
}

export default function ListingsMap({
  listings = [],
  userCoords,
  onRequest,
  currentUserId,
  requestStatus = {},
}) {
  const navigate = useNavigate();

  // MongoDB uses [lng, lat], Leaflet uses [lat, lng]
  const points = listings.map((l) => [
    l.location.coordinates[1],
    l.location.coordinates[0],
  ]);
  if (userCoords) points.push([userCoords.lat, userCoords.lng]);

  return (
    <div className="map-wrap">
      <MapContainer
        center={[11.1271, 78.6569]}
        zoom={7}
        style={{ height: 520, width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />

        {userCoords && (
          <CircleMarker
            center={[userCoords.lat, userCoords.lng]}
            radius={8}
            pathOptions={{
              color: "#b8893b",
              fillColor: "#b8893b",
              fillOpacity: 0.9,
            }}
          >
            <Popup>You are here</Popup>
          </CircleMarker>
        )}

        {listings.map((l) => {
          const status = requestStatus[l._id];
          return (
            <Marker
              key={l._id}
              icon={pinIcon}
              position={[l.location.coordinates[1], l.location.coordinates[0]]}
            >
              <Popup>
                <div className="popup">
                  <strong className="popup-title">{l.title}</strong>
                  <div className="popup-tags">
                    <span className="tag">{l.category}</span>
                    <span className="tag">{l.condition}</span>
                  </div>
                  <div className="popup-price">
                    {l.price === 0 ? "Free" : `₹${l.price}`}
                    <span className="popup-meta">
                      {" "}
                      · {l.quantity} {l.unit}
                    </span>
                  </div>
                  {l.distanceMeters !== undefined && (
                    <div className="popup-meta">
                      {(l.distanceMeters / 1000).toFixed(1)} km away
                    </div>
                  )}
                  <div className="popup-meta">
                    {l.seller?.name}
                    {l.seller?.ratingCount > 0 &&
                      ` ⭐ ${l.seller.ratingAvg} (${l.seller.ratingCount})`}
                  </div>

                  <button
                    className="btn-outline btn-sm popup-btn"
                    onClick={() => navigate(`/listings/${l._id}`)}
                  >
                    View details
                  </button>

                  {l.seller?._id !== currentUserId &&
                    (status ? (
                      <button
                        className="btn-requested btn-sm popup-btn"
                        disabled
                      >
                        {REQUEST_LABELS[status] || "Requested"}
                      </button>
                    ) : (
                      <button
                        className="btn-primary btn-sm popup-btn"
                        onClick={() => onRequest(l._id)}
                      >
                        Request
                      </button>
                    ))}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
