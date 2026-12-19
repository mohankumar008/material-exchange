import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Vite la default marker icon break aagum, ithu fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat, e.latlng.lng),
  });
  return null;
}

// lat/lng maarina map antha idathuku move aagum
function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== null && lng !== null) {
      map.setView([lat, lng], Math.max(map.getZoom(), 13));
    }
  }, [lat, lng, map]);
  return null;
}

export default function LocationPicker({ lat, lng, onPick }) {
  const hasPoint =
    lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

  return (
    <MapContainer
      center={hasPoint ? [lat, lng] : [11.1271, 78.6569]} // Tamil Nadu center
      zoom={hasPoint ? 13 : 7}
      style={{ height: 300, width: "100%", borderRadius: 8 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <Recenter lat={hasPoint ? lat : null} lng={hasPoint ? lng : null} />
      {hasPoint && <Marker position={[lat, lng]} />}
    </MapContainer>
  );
}
