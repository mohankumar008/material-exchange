import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// ellaa markers um screen la theriyura mathiri zoom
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
}) {
  // MongoDB [lng, lat], Leaflet [lat, lng]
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
              color: "#1f4d3a",
              fillColor: "#1f4d3a",
              fillOpacity: 0.8,
            }}
          >
            <Popup>Neenga inga irukkeenga</Popup>
          </CircleMarker>
        )}

        {listings.map((l) => (
          <Marker
            key={l._id}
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
                {l.seller?._id !== currentUserId && (
                  <button
                    className="btn-primary btn-sm popup-btn"
                    onClick={() => onRequest(l._id)}
                  >
                    Request
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
