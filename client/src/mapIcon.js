import L from "leaflet";

export const pinIcon = L.divIcon({
  className: "pin",
  html: `
    <svg width="32" height="44" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0C7.2 0 0 7 0 15.7 0 27.5 16 44 16 44s16-16.5 16-28.3C32 7 24.8 0 16 0z"
            fill="#1f4d3a" stroke="#ffffff" stroke-width="2"/>
      <circle cx="16" cy="15.5" r="6" fill="#ffffff"/>
    </svg>`,
  iconSize: [32, 44],
  iconAnchor: [16, 44],
  popupAnchor: [0, -40],
});
