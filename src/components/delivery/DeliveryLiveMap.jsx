import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet standard icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG Markers
const createPillMarker = (label, color = '#174C3C', iconType = 'rest') => {
  return L.divIcon({
    className: 'custom-leaflet-div-marker',
    html: `
      <div style="
        background: ${color};
        color: #FAF9F2;
        padding: 5px 10px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 700;
        font-family: system-ui, sans-serif;
        display: flex;
        align-items: center;
        gap: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        border: 2px solid #FAF9F2;
        white-space: nowrap;
        transform: translate(-50%, -100%);
      ">
        <span>${iconType === 'rest' ? '🍽️' : iconType === 'ngo' ? '🏠' : '⚡'}</span>
        <span>${label}</span>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
};

const createCourierMarker = (isSimulated = false) => {
  return L.divIcon({
    className: 'custom-courier-div-marker',
    html: `
      <div style="
        position: relative;
        width: 38px;
        height: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-50%, -50%);
      ">
        <div style="
          position: absolute;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: ${isSimulated ? '#F4D98B' : '#10B981'};
          opacity: 0.35;
          animation: leaflet-courier-pulse 1.8s infinite;
        "></div>
        <div style="
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #174C3C;
          border: 2px solid #F4D98B;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        ">
          🛵
        </div>
      </div>
      <style>
        @keyframes leaflet-courier-pulse {
          0% { transform: scale(0.8); opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      </style>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
};

export default function DeliveryLiveMap({
  courierCoords,
  restaurantCoords,
  ngoCoords,
  restaurantName = 'Pickup Kitchen',
  ngoName = 'Relief Shelter',
  currentStage = 'heading_to_pickup',
  isSimulation = false,
  height = '380px',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const courierMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = courierCoords?.lat || restaurantCoords?.lat || 18.5246;
      const initialLng = courierCoords?.lng || restaurantCoords?.lng || 73.8415;

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Markers and Polyline on coords change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous dynamic layers (keep tileLayer)
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    const latLngs = [];

    // 1. Restaurant Marker
    if (restaurantCoords?.lat && restaurantCoords?.lng) {
      const rPoint = [restaurantCoords.lat, restaurantCoords.lng];
      L.marker(rPoint, {
        icon: createPillMarker(restaurantName, '#174C3C', 'rest'),
      }).addTo(map);
      latLngs.push(rPoint);
    }

    // 2. NGO Marker
    if (ngoCoords?.lat && ngoCoords?.lng) {
      const nPoint = [ngoCoords.lat, ngoCoords.lng];
      L.marker(nPoint, {
        icon: createPillMarker(ngoName, '#2D6A4F', 'ngo'),
      }).addTo(map);
      latLngs.push(nPoint);
    }

    // 3. Courier Marker
    if (courierCoords?.lat && courierCoords?.lng) {
      const cPoint = [courierCoords.lat, courierCoords.lng];
      courierMarkerRef.current = L.marker(cPoint, {
        icon: createCourierMarker(isSimulation),
        zIndexOffset: 1000,
      }).addTo(map);
      latLngs.push(cPoint);
    }

    // 4. Draw Route Polyline
    if (latLngs.length >= 2) {
      // Connect Courier -> Restaurant -> NGO
      const routePoints = [];
      if (courierCoords?.lat) routePoints.push([courierCoords.lat, courierCoords.lng]);
      if (restaurantCoords?.lat) routePoints.push([restaurantCoords.lat, restaurantCoords.lng]);
      if (ngoCoords?.lat) routePoints.push([ngoCoords.lat, ngoCoords.lng]);

      if (routePoints.length >= 2) {
        routePolylineRef.current = L.polyline(routePoints, {
          color: isSimulation ? '#D4AF37' : '#174C3C',
          weight: 4.5,
          opacity: 0.85,
          dashArray: isSimulation ? '8, 8' : undefined,
        }).addTo(map);

        map.fitBounds(L.latLngBounds(routePoints), { padding: [40, 40] });
      }
    }
  }, [courierCoords, restaurantCoords, ngoCoords, restaurantName, ngoName, isSimulation]);

  return (
    <div style={{ position: 'relative', width: '100%', borderRadius: '14px', overflow: 'hidden' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height }} />

      {/* Live Map Overlay Tag */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        zIndex: 1000,
        background: 'rgba(23, 76, 60, 0.92)',
        color: '#FAF9F2',
        padding: '5px 12px',
        borderRadius: '20px',
        fontSize: '11px',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backdropFilter: 'blur(6px)',
        border: '1px solid rgba(244, 217, 139, 0.3)',
      }}>
        <span style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: isSimulation ? '#F4D98B' : '#10B981',
          boxShadow: '0 0 6px #10B981',
        }} />
        <span>{isSimulation ? 'SIMULATED DISPATCH ROUTE (DEMO)' : 'LIVE GPS TELEMETRY ACTIVE'}</span>
      </div>
    </div>
  );
}
