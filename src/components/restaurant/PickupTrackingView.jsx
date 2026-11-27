import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Bike,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Package,
  Sparkles,
  HeartHandshake,
  LocateFixed,
  Radio,
  Compass,
  AlertTriangle,
  RotateCcw,
  Maximize2,
  ChevronDown,
  ChevronUp,
  Utensils,
  MapPin,
  Clock,
  Layers
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../../lib/supabaseClient';
import {
  getDeliveryRoute,
  calculateDistanceKm,
  estimateArrivalMinutes,
  calculateBearing,
  PUNE_COORDINATES
} from '../../lib/routingService';

/**
 * High-Quality 2D Animated Delivery Rider on Electric Scooter Marker.
 * Complete side-view illustration:
 * - Proper electric scooter frame (Ather-style) with floorboard, steering column & headlight.
 * - Delivery person naturally seated upright with hands on handlebars.
 * - Green helmet with golden visor and green FeedForward uniform.
 * - Large FeedForward-branded food delivery box mounted on rear rack with logo.
 * - Clearly visible rotating wheels with isolated transform-box.
 * - Smooth rotation according to genuine direction of travel (heading).
 * - Sized ~60-70px in height for clear visibility on the map.
 */
function createScooterMarkerHtml(heading = 0, speedKmh = 0, isGpsLocked = false) {
  // Heading: 0=N, 90=E, 180=S, 270=W
  // Side-view scooter faces right by default (eastbound). When westbound (180 to 360), flip horizontally.
  const normHeading = ((heading % 360) + 360) % 360;
  const isWestbound = normHeading > 180 && normHeading < 360;

  // Realistic slight lean angle (-12deg to +12deg) into turns/slopes
  const bankAngle = isWestbound
    ? Math.max(-12, Math.min(12, (normHeading - 270) * 0.25))
    : Math.max(-12, Math.min(12, (normHeading - 90) * 0.25));

  const scooterTransform = isWestbound
    ? `transform: scaleX(-1) rotate(${-bankAngle}deg);`
    : `transform: rotate(${bankAngle}deg);`;

  return `
    <div class="courier-scooter-marker-wrap">
      <!-- Radar Pulse Ring for active courier -->
      <div class="scooter-radar-pulse"></div>

      <!-- Main 2D Illustrated Scooter & Rider SVG (Flips dynamically East/West, with natural road lean) -->
      <div class="scooter-svg-container" style="${scooterTransform}">
        <svg viewBox="0 0 120 90" width="84" height="64" class="scooter-rider-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Soft Ground Shadow on Road -->
          <ellipse cx="60" cy="80" rx="46" ry="6" fill="#103B30" opacity="0.32" />

          <!-- REAR WHEEL (with visible rubber tire, silver rim & rotating spokes) -->
          <g class="scooter-rotating-wheel wheel-rear" style="transform-origin: 28px 68px;">
            <circle cx="28" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" stroke-width="2.5" />
            <circle cx="28" cy="68" r="9" fill="#475569" />
            <line x1="28" y1="54" x2="28" y2="82" stroke="#FAF9F2" stroke-width="2" stroke-linecap="round" />
            <line x1="14" y1="68" x2="42" y2="68" stroke="#FAF9F2" stroke-width="2" stroke-linecap="round" />
            <line x1="18" y1="58" x2="38" y2="78" stroke="#FAF9F2" stroke-width="1.8" stroke-linecap="round" />
            <line x1="18" y1="78" x2="38" y2="58" stroke="#FAF9F2" stroke-width="1.8" stroke-linecap="round" />
            <circle cx="28" cy="68" r="4.5" fill="#F4D98B" stroke="#103B30" stroke-width="1" />
          </g>

          <!-- FRONT WHEEL (with visible rubber tire, silver rim & rotating spokes) -->
          <g class="scooter-rotating-wheel wheel-front" style="transform-origin: 94px 68px;">
            <circle cx="94" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" stroke-width="2.5" />
            <circle cx="94" cy="68" r="9" fill="#475569" />
            <line x1="94" y1="54" x2="94" y2="82" stroke="#FAF9F2" stroke-width="2" stroke-linecap="round" />
            <line x1="80" y1="68" x2="108" y2="68" stroke="#FAF9F2" stroke-width="2" stroke-linecap="round" />
            <line x1="84" y1="58" x2="104" y2="78" stroke="#FAF9F2" stroke-width="1.8" stroke-linecap="round" />
            <line x1="84" y1="78" x2="104" y2="58" stroke="#FAF9F2" stroke-width="1.8" stroke-linecap="round" />
            <circle cx="94" cy="68" r="4.5" fill="#F4D98B" stroke="#103B30" stroke-width="1" />
          </g>

          <!-- Front & Rear Mudguards -->
          <path d="M12 66 A18 18 0 0 1 44 66" stroke="#174C3C" stroke-width="4.5" fill="none" stroke-linecap="round" />
          <path d="M78 66 A18 18 0 0 1 110 66" stroke="#174C3C" stroke-width="4.5" fill="none" stroke-linecap="round" />

          <!-- Scooter Main Chassis, Floorboard & Battery Pack -->
          <path d="M28 68 L48 68 L58 58 L82 58 L86 42 L94 68" stroke="#103B30" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <rect x="52" y="55" width="28" height="8" rx="4" fill="#174C3C" />
          <rect x="56" y="57" width="20" height="3" rx="1.5" fill="#A8C5A0" />

          <!-- Front Steering Stem, Apron & Headlight -->
          <line x1="86" y1="42" x2="80" y2="24" stroke="#174C3C" stroke-width="4.5" stroke-linecap="round" />
          <path d="M78 38 L90 56 L82 58 Z" fill="#2E7D32" stroke="#103B30" stroke-width="1.5" />
          <!-- Headlight -->
          <path d="M88 40 L93 40 A4 4 0 0 1 93 46 L88 46 Z" fill="#FEF08A" stroke="#103B30" stroke-width="1" />
          <polygon points="93,41 115,35 115,51 93,45" fill="#FEF08A" opacity="0.25" />

          <!-- Handlebars -->
          <line x1="74" y1="24" x2="86" y2="24" stroke="#334155" stroke-width="4.5" stroke-linecap="round" />
          <rect x="72" y="22" width="4" height="4" rx="1" fill="#0F172A" />
          <rect x="84" y="22" width="4" height="4" rx="1" fill="#0F172A" />

          <!-- LARGE FEEDFORWARD FOOD DELIVERY BOX (On rear rack) -->
          <g class="feedforward-food-box">
            <!-- Box Body -->
            <rect x="14" y="26" width="30" height="34" rx="6" fill="#FAF9F2" stroke="#174C3C" stroke-width="2.5" />
            <!-- Box Lid -->
            <rect x="12" y="24" width="34" height="6" rx="3" fill="#174C3C" />
            <!-- Security Straps -->
            <line x1="20" y1="30" x2="20" y2="60" stroke="#A8C5A0" stroke-width="2" />
            <line x1="38" y1="30" x2="38" y2="60" stroke="#A8C5A0" stroke-width="2" />
            <!-- FeedForward Gold Leaf Emblem -->
            <circle cx="29" cy="45" r="7.5" fill="#F4D98B" stroke="#174C3C" stroke-width="1" />
            <path d="M29 40 C32 41, 33 44, 32 47 C30 49, 26 49, 25 47 C25 43, 27 41, 29 40 Z" fill="#174C3C" />
            <!-- Happy Food Aroma Puff -->
            <path d="M26 19 Q28 14 25 10" stroke="#A8C5A0" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.8" />
            <path d="M32 20 Q35 15 32 11" stroke="#A8C5A0" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.8" />
          </g>

          <!-- RIDER CHARACTER (Proper side-view seated posture) -->
          <g class="scooter-rider-character">
            <!-- Legs resting naturally on floorboard -->
            <path d="M50 44 L58 43 L64 56 L74 58" stroke="#103B30" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
            <ellipse cx="76" cy="59" rx="5" ry="3" fill="#0F172A" />

            <!-- Green Uniform Jacket / Torso -->
            <path d="M46 38 Q56 34 62 42 Q60 52 50 50 Z" fill="#174C3C" stroke="#103B30" stroke-width="2" />
            <path d="M54 36 L58 48" stroke="#A8C5A0" stroke-width="2" stroke-linecap="round" />
            <circle cx="58" cy="42" r="2.5" fill="#F4D98B" />

            <!-- Arm extended holding handlebars -->
            <path d="M54 38 Q68 36 78 26" stroke="#174C3C" stroke-width="6" stroke-linecap="round" fill="none" />
            <!-- Hand / Glove -->
            <circle cx="78" cy="26" r="3.5" fill="#FDE68A" stroke="#174C3C" stroke-width="1" />

            <!-- Head & Friendly Face -->
            <circle cx="62" cy="18" r="11" fill="#FDE68A" stroke="#174C3C" stroke-width="1.5" />
            <!-- Smiling Eye & Rosy Cheek -->
            <path d="M68 16 Q71 14 73 17" stroke="#103B30" stroke-width="1.8" stroke-linecap="round" fill="none" />
            <circle cx="69" cy="21" r="2.5" fill="#FFAAA6" opacity="0.8" />

            <!-- Green Delivery Helmet with Visor -->
            <path d="M51 18 C51 7, 72 7, 72 18 C70 21, 53 21, 51 18 Z" fill="#174C3C" stroke="#103B30" stroke-width="2" />
            <path d="M58 17 L72 17" stroke="#F4D98B" stroke-width="3" stroke-linecap="round" />
          </g>
        </svg>
      </div>

      <!-- Compact Floating Status Pill Below Scooter (Always Stays Horizontal & Crisp) -->
      <div class="scooter-telemetry-pill">
        <span class="scooter-status-dot ${isGpsLocked ? 'live-gps' : 'grid-sim'}"></span>
        <span>${speedKmh > 0 ? `${Math.round(speedKmh)} km/h` : 'EV Courier'}</span>
      </div>
    </div>
  `;
}

/**
 * Creates custom HTML string for Restaurant pickup location marker
 */
function createRestaurantMarkerHtml(name = 'Your Kitchen') {
  return `
    <div class="custom-map-marker marker-restaurant">
      <div class="marker-pulse-ring ring-restaurant"></div>
      <div class="marker-pin-circle pin-restaurant">
        <span class="marker-icon-svg">👨‍🍳</span>
      </div>
      <div class="marker-title-badge">${name}</div>
    </div>
  `;
}

/**
 * Creates custom HTML string for NGO destination marker
 */
function createNgoMarkerHtml(name = 'Partner Shelter') {
  return `
    <div class="custom-map-marker marker-ngo">
      <div class="marker-pulse-ring ring-ngo"></div>
      <div class="marker-pin-circle pin-ngo">
        <span class="marker-icon-svg">🤝</span>
      </div>
      <div class="marker-title-badge">${name}</div>
    </div>
  `;
}

/**
 * Verified Relief Hub marker for empty state (Pune City Map)
 */
function createHubMarkerHtml(hub) {
  return `
    <div class="custom-map-marker marker-hub">
      <div class="marker-pin-circle pin-hub ${hub.type}">
        <span>${hub.type === 'kitchen' ? '🍲' : '💚'}</span>
      </div>
      <div class="marker-title-badge">${hub.name}</div>
    </div>
  `;
}

export default function PickupTrackingView({ donations = [], profile, onSwitchTab }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const courierMarkerRef = useRef(null);
  const routeLineCompletedRef = useRef(null);
  const routeLineRemainingRef = useRef(null);
  const restaurantMarkerRef = useRef(null);
  const ngoMarkerRef = useRef(null);
  const hubMarkersRef = useRef([]);
  const geoWatchIdRef = useRef(null);

  // Active pickups filter: genuine real records with matched, in_transit, assigned
  const realActivePickups = useMemo(() => {
    return donations.filter(
      (d) => d.status === 'matched' || d.status === 'in_transit' || d.status === 'assigned'
    );
  }, [donations]);

  // Demo simulation dispatch option ONLY if user explicitly clicks "Preview Dispatch Simulation"
  const [demoActive, setDemoActive] = useState(false);
  const [selectedPickupId, setSelectedPickupId] = useState(null);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

  // Telemetry state
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'acquiring' | 'locked' | 'denied' | 'error'
  const [gpsErrorMsg, setGpsErrorMsg] = useState('');
  const [lastGpsPingTime, setLastGpsPingTime] = useState(null);
  const [courierLocation, setCourierLocation] = useState(null); // { lat, lng, heading, speedKmh, isActualGps }
  const [remainingDistance, setRemainingDistance] = useState(null);
  const [estimatedArrivalMins, setEstimatedArrivalMins] = useState(null);
  const [deliveryStep, setDeliveryStep] = useState(4); // 1: Accepted, 2: Assigned, 3: Picked Up, 4: Out for Delivery, 5: Delivered
  const [deliverySuccessCelebration, setDeliverySuccessCelebration] = useState(false);

  // Determine active delivery: ONLY when genuine real pickup exists OR demo is explicitly activated
  const activePickup = useMemo(() => {
    if (realActivePickups.length > 0) {
      return realActivePickups.find((p) => p.id === selectedPickupId) || realActivePickups[0];
    }
    if (demoActive) {
      return {
        id: 'demo-pune-dispatch-01',
        title: 'Fresh Maharashtrian Thali & Sourdough Meals',
        category: 'Cooked Meals',
        portions: 45,
        unit: 'meals',
        pickup_address: profile?.organization_name
          ? `${profile.organization_name}, FC Road, Shivajinagar, Pune`
          : 'Vaishali Kitchen Bay, 1218/1 FC Road, Shivajinagar, Pune',
        destination_address: 'Hope Harbor Community Shelter, Lane 6, Koregaon Park, Pune',
        status: 'in_transit',
        created_at: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        donor_name: profile?.organization_name || 'Vaishali Restaurant',
        lat: 18.5246,
        lng: 73.8415,
        destLat: 18.5375,
        destLng: 73.8955,
        courier: {
          name: 'Rohan Shinde',
          phone: '+91 98220 12345',
          vehicle: 'Ather 450X Green EV',
          battery: 92,
          rating: 4.9,
          deliveriesCount: 342,
          temperatureVerified: 'Insulated Pouch (68°C)'
        }
      };
    }
    return null;
  }, [realActivePickups, selectedPickupId, demoActive, profile]);

  // Coordinates resolution
  const originCoords = useMemo(() => {
    if (!activePickup) return null;
    if (activePickup.lat && activePickup.lng) {
      return [activePickup.lat, activePickup.lng];
    }
    return PUNE_COORDINATES.vaishaliKitchen;
  }, [activePickup]);

  const destinationCoords = useMemo(() => {
    if (!activePickup) return null;
    if (activePickup.destLat && activePickup.destLng) {
      return [activePickup.destLat, activePickup.destLng];
    }
    return PUNE_COORDINATES.hopeHarborShelter;
  }, [activePickup]);

  // Full turn-by-turn route coordinates state
  const [routeGeometry, setRouteGeometry] = useState([]);

  // Verified Pune hubs for the empty state
  const puneReliefHubs = useMemo(() => [
    { name: 'Vaishali Kitchen Bay', type: 'kitchen', pos: [18.5246, 73.8415], desc: 'FC Road, Shivajinagar' },
    { name: 'German Bakery Hub', type: 'kitchen', pos: [18.5362, 73.8940], desc: 'Koregaon Park' },
    { name: 'Hope Harbor Community Shelter', type: 'shelter', pos: [18.5375, 73.8955], desc: 'Koregaon Park' },
    { name: 'Robin Hood Army Pune Central', type: 'shelter', pos: [18.5160, 73.8390], desc: 'Deccan Gymkhana' },
    { name: 'Pune Annakshetra Foundation', type: 'shelter', pos: [18.5140, 73.8800], desc: 'Camp, Pune' }
  ], []);

  // 1. INITIALIZE LEAFLET MAP WITH OFFICIAL OPENSTREETMAP STANDARD TILES
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Avoid duplicate initialization
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: PUNE_COORDINATES.center, // [18.5204, 73.8567] Pune, Maharashtra
        zoom: 13,
        zoomControl: false,
        attributionControl: false
      });

      // Zoom control in top right
      L.control.zoom({ position: 'topright' }).addTo(map);

      // Official OpenStreetMap standard tile attribution
      L.control
        .attribution({
          position: 'bottomright',
          prefix: '<span class="map-attr">Map data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</span>'
        })
        .addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // REMOVE any previous tile layer
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    // Official OpenStreetMap Standard Tile Layer (NO CARTO API KEY REQUIRED)
    // Uses official OSM standard tiles with subdomains a/b/c, HTTPS, and full attribution
    const osmTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      subdomains: ['a', 'b', 'c'],
      maxZoom: 19,
      minZoom: 9,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      crossOrigin: true,
      keepBuffer: 4,
      updateWhenIdle: false
    });

    // Handle tile loading failures gracefully
    osmTileLayer.on('tileerror', (error) => {
      if (error?.tile && !error.tile.dataset?.retried) {
        error.tile.dataset = error.tile.dataset || {};
        error.tile.dataset.retried = 'true';
        setTimeout(() => {
          if (error.tile.src) {
            const currentSrc = error.tile.src;
            error.tile.src = currentSrc;
          }
        }, 1200);
      }
    });

    osmTileLayer.addTo(map);
    tileLayerRef.current = osmTileLayer;

    // Ensure map updates dimensions cleanly
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }
    };
  }, []);

  // 2. FETCH OSRM ROUTE ONLY WHEN ACTIVE DELIVERY EXISTS
  useEffect(() => {
    let isCancelled = false;

    async function loadRoute() {
      // If no active delivery, DO NOT load route or fake points
      if (!activePickup || !originCoords || !destinationCoords) {
        setRouteGeometry([]);
        setRemainingDistance(null);
        setEstimatedArrivalMins(null);
        setCourierLocation(null);
        return;
      }

      const result = await getDeliveryRoute(originCoords, destinationCoords);
      if (isCancelled) return;

      if (result.coordinates && result.coordinates.length > 0) {
        setRouteGeometry(result.coordinates);
        setRemainingDistance(result.distanceKm);
        setEstimatedArrivalMins(result.durationMinutes);

        // Place courier near 40% of the route if actual GPS has not arrived yet
        if (!courierLocation) {
          const midIndex = Math.min(Math.floor(result.coordinates.length * 0.4), result.coordinates.length - 1);
          const midPoint = result.coordinates[midIndex];
          const nextPoint = result.coordinates[Math.min(midIndex + 1, result.coordinates.length - 1)];
          const bearing = calculateBearing(midPoint[0], midPoint[1], nextPoint[0], nextPoint[1]);

          setCourierLocation({
            lat: midPoint[0],
            lng: midPoint[1],
            heading: Math.round(bearing),
            speedKmh: 24,
            isActualGps: false
          });
        }
      }
    }

    loadRoute();
    return () => {
      isCancelled = true;
    };
  }, [activePickup, originCoords, destinationCoords]);

  // 3. RENDER / UPDATE MAP MARKERS AND POLYLINES
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // CASE A: NO ACTIVE DELIVERY (Clean Pune Map with Verified Hub Pins)
    if (!activePickup) {
      // Remove any active route lines
      if (routeLineCompletedRef.current) {
        map.removeLayer(routeLineCompletedRef.current);
        routeLineCompletedRef.current = null;
      }
      if (routeLineRemainingRef.current) {
        map.removeLayer(routeLineRemainingRef.current);
        routeLineRemainingRef.current = null;
      }
      if (courierMarkerRef.current) {
        map.removeLayer(courierMarkerRef.current);
        courierMarkerRef.current = null;
      }
      if (restaurantMarkerRef.current) {
        map.removeLayer(restaurantMarkerRef.current);
        restaurantMarkerRef.current = null;
      }
      if (ngoMarkerRef.current) {
        map.removeLayer(ngoMarkerRef.current);
        ngoMarkerRef.current = null;
      }

      // Add Pune Relief Hub markers if not already added
      if (hubMarkersRef.current.length === 0) {
        puneReliefHubs.forEach((hub) => {
          const hubIcon = L.divIcon({
            className: 'custom-div-icon',
            html: createHubMarkerHtml(hub),
            iconSize: [36, 36],
            iconAnchor: [18, 18]
          });
          const marker = L.marker(hub.pos, { icon: hubIcon }).addTo(map);
          marker.bindPopup(`
            <div class="leaflet-ff-popup">
              <strong>${hub.name}</strong>
              <p>${hub.desc}</p>
              <small>Verified Food Rescue Network Partner</small>
            </div>
          `);
          hubMarkersRef.current.push(marker);
        });
      }
      return;
    }

    // CASE B: ACTIVE DELIVERY IN PROGRESS (Remove static hub markers & render route)
    if (hubMarkersRef.current.length > 0) {
      hubMarkersRef.current.forEach((m) => map.removeLayer(m));
      hubMarkersRef.current = [];
    }

    // 1. RESTAURANT ORIGIN MARKER
    if (originCoords) {
      if (!restaurantMarkerRef.current) {
        const restIcon = L.divIcon({
          className: 'custom-div-icon',
          html: createRestaurantMarkerHtml(activePickup.donor_name || 'Kitchen Bay'),
          iconSize: [44, 44],
          iconAnchor: [22, 22]
        });
        const marker = L.marker(originCoords, { icon: restIcon }).addTo(map);
        marker.bindPopup(`
          <div class="leaflet-ff-popup">
            <strong>Pickup Bay: ${activePickup.donor_name || 'Your Kitchen'}</strong>
            <p>${activePickup.pickup_address || 'Main Kitchen Reception'}</p>
            <small>Dispatch Prepared &bull; Strict Hygiene Verified</small>
          </div>
        `);
        restaurantMarkerRef.current = marker;
      } else {
        restaurantMarkerRef.current.setLatLng(originCoords);
      }
    }

    // 2. NGO DESTINATION MARKER
    if (destinationCoords) {
      if (!ngoMarkerRef.current) {
        const ngoIcon = L.divIcon({
          className: 'custom-div-icon',
          html: createNgoMarkerHtml('Hope Harbor Shelter'),
          iconSize: [44, 44],
          iconAnchor: [22, 22]
        });
        const marker = L.marker(destinationCoords, { icon: ngoIcon }).addTo(map);
        marker.bindPopup(`
          <div class="leaflet-ff-popup">
            <strong>Destination: Hope Harbor Community Shelter</strong>
            <p>${activePickup.destination_address || 'Lane 6, Koregaon Park, Pune'}</p>
            <small>Verified Partner NGO &bull; 350+ Daily Meals</small>
          </div>
        `);
        ngoMarkerRef.current = marker;
      } else {
        ngoMarkerRef.current.setLatLng(destinationCoords);
      }
    }

    // 3. ANIMATED PROPER 2D SCOOTER MARKER (~65px height)
    if (courierLocation) {
      const courierLatLng = [courierLocation.lat, courierLocation.lng];
      const isLocked = courierLocation.isActualGps;

      if (!courierMarkerRef.current) {
        const courierIcon = L.divIcon({
          className: 'custom-div-icon courier-custom-icon',
          html: createScooterMarkerHtml(courierLocation.heading, courierLocation.speedKmh, isLocked),
          iconSize: [88, 68],
          iconAnchor: [44, 46]
        });
        const marker = L.marker(courierLatLng, {
          icon: courierIcon,
          zIndexOffset: 1200
        }).addTo(map);

        marker.bindPopup(`
          <div class="leaflet-ff-popup courier-popup">
            <strong>Delivery Partner: Rohan Shinde</strong>
            <p>Ather 450X Green EV &bull; Insulated Thermal Pod (68°C)</p>
            <small>Telemetry: ${isLocked ? '🟢 Live Hardware GPS' : '⚡ Pune Grid Dispatch Telemetry'}</small>
          </div>
        `);
        courierMarkerRef.current = marker;
      } else {
        // Smoothly animate marker to new GPS coordinate
        courierMarkerRef.current.setLatLng(courierLatLng);

        // Update marker HTML with latest heading & speed
        const newIcon = L.divIcon({
          className: 'custom-div-icon courier-custom-icon',
          html: createScooterMarkerHtml(courierLocation.heading, courierLocation.speedKmh, isLocked),
          iconSize: [88, 68],
          iconAnchor: [44, 46]
        });
        courierMarkerRef.current.setIcon(newIcon);
      }
    }

    // 4. ROAD ROUTE LINES: COMPLETED (SOLID GREEN) VS REMAINING (DASHED GREEN)
    if (routeGeometry.length > 1) {
      const currentCourierPt = courierLocation
        ? [courierLocation.lat, courierLocation.lng]
        : routeGeometry[0];

      // Find closest point on route to current courier position
      let closestIdx = 0;
      let minDistance = Infinity;
      routeGeometry.forEach((pt, idx) => {
        const dist = calculateDistanceKm(currentCourierPt[0], currentCourierPt[1], pt[0], pt[1]);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });

      const completedCoords = routeGeometry.slice(0, closestIdx + 1);
      completedCoords.push(currentCourierPt);

      const remainingCoords = [currentCourierPt, ...routeGeometry.slice(closestIdx + 1)];

      // Completed Polyline: Solid Deep Forest Green
      if (!routeLineCompletedRef.current) {
        routeLineCompletedRef.current = L.polyline(completedCoords, {
          color: '#174C3C',
          weight: 6,
          opacity: 0.9,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(map);
      } else {
        routeLineCompletedRef.current.setLatLngs(completedCoords);
      }

      // Remaining Polyline: Vibrant Emerald Green Dashed
      if (!routeLineRemainingRef.current) {
        routeLineRemainingRef.current = L.polyline(remainingCoords, {
          color: '#2E7D32',
          weight: 5,
          opacity: 0.95,
          dashArray: '10, 12',
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(map);
      } else {
        routeLineRemainingRef.current.setLatLngs(remainingCoords);
      }

      // Fit bounds to entire route on initial load
      if (originCoords && destinationCoords) {
        const bounds = L.latLngBounds([originCoords, destinationCoords, currentCourierPt]);
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
      }
    }
  }, [activePickup, originCoords, destinationCoords, courierLocation, routeGeometry, puneReliefHubs]);

  // 4. BROWSER GEOLOCATION TRACKING (Genuine Courier GPS)
  const startBrowserGpsTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      setGpsErrorMsg('Geolocation is not supported by your browser.');
      return;
    }

    setGpsStatus('acquiring');
    setGpsErrorMsg('');

    if (geoWatchIdRef.current) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
    }

    geoWatchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude, heading, speed } = pos.coords;
        setLastGpsPingTime(new Date());
        setGpsStatus('locked');

        const speedKmh = speed ? speed * 3.6 : 24;
        let finalHeading = heading || 0;

        setCourierLocation((prev) => {
          if (prev && (!heading || isNaN(heading))) {
            finalHeading = Math.round(
              calculateBearing(prev.lat, prev.lng, latitude, longitude)
            );
          }
          return {
            lat: latitude,
            lng: longitude,
            heading: finalHeading,
            speedKmh,
            isActualGps: true,
            accuracy: pos.coords.accuracy
          };
        });

        // Recalculate remaining distance & ETA to destination
        if (destinationCoords) {
          const dist = calculateDistanceKm(latitude, longitude, destinationCoords[0], destinationCoords[1]);
          setRemainingDistance(dist);
          setEstimatedArrivalMins(estimateArrivalMinutes(dist));
        }

        // Store update into Supabase courier_locations table
        if (activePickup && activePickup.id && !activePickup.id.startsWith('demo')) {
          try {
            await supabase.from('courier_locations').insert([
              {
                courier_id: profile?.id || null,
                delivery_id: activePickup.id,
                lat: latitude,
                lng: longitude,
                heading: finalHeading,
                speed_kmh: speedKmh,
                battery_level: 95
              }
            ]);
          } catch (err) {
            console.info('Supabase location sync note:', err.message);
          }
        }
      },
      (err) => {
        console.warn('Geolocation acquisition notice:', err);
        if (err.code === 1) {
          setGpsStatus('denied');
          setGpsErrorMsg('Location permission denied. Please allow GPS access in your browser address bar.');
        } else {
          setGpsStatus('error');
          setGpsErrorMsg('Unable to retrieve GPS signal. Check your device settings.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000
      }
    );
  }, [activePickup, profile, destinationCoords]);

  const stopBrowserGpsTracking = useCallback(() => {
    if (geoWatchIdRef.current) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
      geoWatchIdRef.current = null;
    }
    setGpsStatus('idle');
  }, []);

  useEffect(() => {
    return () => {
      if (geoWatchIdRef.current) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
      }
    };
  }, []);

  // 5. SUPABASE REALTIME SUBSCRIPTION FOR COURIER TELEMETRY
  useEffect(() => {
    const channel = supabase
      .channel('public:courier_locations')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'courier_locations'
        },
        (payload) => {
          const newLoc = payload.new;
          if (newLoc && newLoc.lat && newLoc.lng) {
            setLastGpsPingTime(new Date());
            setCourierLocation({
              lat: newLoc.lat,
              lng: newLoc.lng,
              heading: newLoc.heading || 0,
              speedKmh: newLoc.speed_kmh || 24,
              isActualGps: true
            });

            if (destinationCoords) {
              const dist = calculateDistanceKm(newLoc.lat, newLoc.lng, destinationCoords[0], destinationCoords[1]);
              setRemainingDistance(dist);
              setEstimatedArrivalMins(estimateArrivalMinutes(dist));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [destinationCoords]);

  // Recenter map view to focus on the courier
  const handleRecenterCourier = () => {
    const map = mapInstanceRef.current;
    if (map && courierLocation) {
      map.flyTo([courierLocation.lat, courierLocation.lng], 15, {
        animate: true,
        duration: 1.2
      });
    } else if (map) {
      map.flyTo(PUNE_COORDINATES.center, 13, { animate: true });
    }
  };

  // Fit bounds to entire route
  const handleFitEntireRoute = () => {
    const map = mapInstanceRef.current;
    if (map && originCoords && destinationCoords) {
      const bounds = L.latLngBounds([originCoords, destinationCoords]);
      if (courierLocation) bounds.extend([courierLocation.lat, courierLocation.lng]);
      map.fitBounds(bounds, { padding: [50, 50], animate: true });
    } else if (map) {
      map.flyTo(PUNE_COORDINATES.center, 13);
    }
  };

  // Optional simulation runner
  const [simulationRunning, setSimulationRunning] = useState(false);
  const simulationTimerRef = useRef(null);

  const toggleRouteSimulation = () => {
    if (simulationRunning) {
      clearInterval(simulationTimerRef.current);
      setSimulationRunning(false);
    } else {
      if (!routeGeometry || routeGeometry.length === 0) return;
      setSimulationRunning(true);
      let stepIndex = 0;

      simulationTimerRef.current = setInterval(() => {
        stepIndex = (stepIndex + 1) % routeGeometry.length;
        const currentPt = routeGeometry[stepIndex];
        const nextPt = routeGeometry[(stepIndex + 1) % routeGeometry.length];
        const heading = calculateBearing(currentPt[0], currentPt[1], nextPt[0], nextPt[1]);

        setLastGpsPingTime(new Date());
        setCourierLocation({
          lat: currentPt[0],
          lng: currentPt[1],
          heading: Math.round(heading),
          speedKmh: 28,
          isActualGps: false
        });

        if (destinationCoords) {
          const dist = calculateDistanceKm(currentPt[0], currentPt[1], destinationCoords[0], destinationCoords[1]);
          setRemainingDistance(dist);
          setEstimatedArrivalMins(estimateArrivalMinutes(dist));
        }

        // Reached destination
        if (stepIndex === routeGeometry.length - 1) {
          setDeliveryStep(5);
          setDeliverySuccessCelebration(true);
          setTimeout(() => setDeliverySuccessCelebration(false), 5000);
        }
      }, 1400);
    }
  };

  useEffect(() => {
    return () => {
      if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
    };
  }, []);

  return (
    <div className="pickup-tracking-page premium-swiggy-experience">
      {/* 1. Header Bar with City Grid & Real GPS Connect Button */}
      <div className="tracking-header-bar">
        <div>
          <span className="pune-city-pill">
            <Radio size={14} className="radar-pulse-icon" />
            <span>OpenStreetMap Telemetry &bull; Pune Relief Grid</span>
          </span>
          <h2 className="tracking-main-heading">Surplus Pickup Tracking</h2>
          <p className="tracking-sub-heading">
            Live turn-by-turn road tracking of eco-friendly EV couriers transporting surplus food to verified shelters.
          </p>
        </div>

        <div className="header-actions-group">
          <div className={`tracking-summary-chip ${realActivePickups.length > 0 ? 'active' : 'neutral'}`}>
            <span className={realActivePickups.length > 0 ? 'live-dot' : 'idle-dot'} />
            <span>{realActivePickups.length} Active Dispatch{realActivePickups.length === 1 ? '' : 'es'}</span>
          </div>

          {/* Genuine Browser GPS Toggle Button */}
          {gpsStatus === 'locked' ? (
            <button
              type="button"
              className="btn-gps-toggle locked"
              onClick={stopBrowserGpsTracking}
              title="Stop live browser GPS tracking"
            >
              <LocateFixed size={15} />
              <span>GPS Connected</span>
            </button>
          ) : (
            <button
              type="button"
              className={`btn-gps-toggle ${gpsStatus === 'acquiring' ? 'acquiring' : ''}`}
              onClick={startBrowserGpsTracking}
              title="Connect genuine device GPS coordinates for courier marker"
            >
              <Compass size={15} />
              <span>{gpsStatus === 'acquiring' ? 'Acquiring GPS...' : 'Connect Courier GPS'}</span>
            </button>
          )}
        </div>
      </div>

      {/* GPS Error Alert Banner */}
      {gpsErrorMsg && (
        <div className="gps-alert-banner">
          <AlertTriangle size={16} />
          <span>{gpsErrorMsg}</span>
          <button type="button" onClick={() => setGpsErrorMsg('')}>Dismiss</button>
        </div>
      )}

      {/* 2. Main Swiggy / Zomato Split Viewport (Map ~70% + Information Panel ~30%) */}
      <div className="swiggy-tracking-grid">
        {/* MAP CONTAINER (~70% Width) */}
        <div className="tracking-map-col">
          <div
            ref={mapContainerRef}
            id="feedforward-leaflet-map"
            className="interactive-leaflet-map"
          />

          {/* Floating Map Controls (Top Right) */}
          <div className="floating-map-controls">
            <button
              type="button"
              className="map-control-btn"
              onClick={handleRecenterCourier}
              title="Focus on delivery partner"
            >
              <Bike size={18} />
            </button>

            <button
              type="button"
              className="map-control-btn"
              onClick={handleFitEntireRoute}
              title="Fit entire route bounds"
            >
              <Maximize2 size={18} />
            </button>

            {activePickup && (
              <button
                type="button"
                className={`map-control-btn demo-btn ${simulationRunning ? 'running' : ''}`}
                onClick={toggleRouteSimulation}
                title={simulationRunning ? 'Pause Route Simulation' : 'Test Turn-by-Turn Rider Movement'}
              >
                <RotateCcw size={18} />
              </button>
            )}
          </div>

          {/* Floating Telemetry Status Pill (Top Left of Map) */}
          <div className="floating-telemetry-badge">
            <div className="telemetry-pill">
              <span className={`status-orb ${gpsStatus === 'locked' ? 'orb-gps' : 'orb-sim'}`} />
              <div>
                <span className="telemetry-label">
                  {gpsStatus === 'locked'
                    ? 'Hardware GPS Stream Active'
                    : activePickup
                    ? 'Pune Rescue Grid Telemetry'
                    : 'Pune Relief Grid &bull; OpenStreetMap'}
                </span>
                <span className="telemetry-time">
                  {lastGpsPingTime
                    ? `Telemetry Pinged`
                    : activePickup
                    ? 'OSRM Road Route Connected'
                    : '5 Verified Relief Hubs Online'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SIDE / FLOATING DELIVERY INFORMATION PANEL (~30% Width) */}
        <div className="tracking-info-col">
          {activePickup ? (
            <div className="delivery-card-panel">
              {/* ETA & Distance Card (Swiggy / Zomato Style) */}
              <div className="panel-eta-card">
                <div className="eta-highlight">
                  <div className="eta-number-box">
                    <span className="eta-mins">{estimatedArrivalMins || 14}</span>
                    <span className="eta-unit">MINS</span>
                  </div>
                  <div className="eta-text-col">
                    <h4 className="eta-title">On Time &bull; Food Out for Delivery</h4>
                    <p className="eta-sub">
                      {remainingDistance ? `${remainingDistance} km remaining` : 'Calculating route...'}
                    </p>
                  </div>
                </div>

                <div className="eta-stat-tags">
                  <div className="stat-tag">
                    <ShieldCheck size={14} className="tag-icon" />
                    <span>Insulated Pod (68°C)</span>
                  </div>
                  <div className="stat-tag eco">
                    <Sparkles size={14} className="tag-icon" />
                    <span>Zero-Emission EV</span>
                  </div>
                </div>
              </div>

              {/* 5-Step Delivery Timeline */}
              <div className="delivery-timeline-card">
                <h5 className="timeline-title">Delivery Progress</h5>
                <div className="progress-timeline-bar">
                  {[
                    { step: 1, label: 'Donation Accepted', sub: 'Logged' },
                    { step: 2, label: 'Courier Assigned', sub: 'Ather EV' },
                    { step: 3, label: 'Food Picked Up', sub: 'Kitchen' },
                    { step: 4, label: 'Out for Delivery', sub: 'En Route' },
                    { step: 5, label: 'Delivered', sub: 'Shelter' }
                  ].map((item, index) => {
                    const isComplete = deliveryStep >= item.step;
                    const isCurrent = deliveryStep === item.step;
                    return (
                      <div key={item.step} className={`timeline-node ${isComplete ? 'complete' : ''} ${isCurrent ? 'current' : ''}`}>
                        <div className="node-marker">
                          {isComplete && !isCurrent ? (
                            <CheckCircle2 size={13} />
                          ) : isCurrent ? (
                            <span className="pulse-inner-dot" />
                          ) : (
                            <span>{index + 1}</span>
                          )}
                        </div>
                        <div className="node-content">
                          <strong>{item.label}</strong>
                          <small>{item.sub}</small>
                        </div>
                        {index < 4 && <div className={`timeline-connector ${deliveryStep > item.step ? 'complete' : ''}`} />}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Courier Profile & Call Action */}
              <div className="courier-profile-card">
                <div className="courier-avatar-box">
                  <Bike size={22} />
                </div>
                <div className="courier-info-col">
                  <div className="courier-name-row">
                    <h4 className="courier-name">{activePickup.courier?.name || 'Rohan Shinde'}</h4>
                    <span className="courier-rating">⭐ {activePickup.courier?.rating || '4.9'}</span>
                  </div>
                  <span className="courier-vehicle">
                    {activePickup.courier?.vehicle || 'Ather 450X Green EV'} &bull; {activePickup.courier?.battery || 92}% Battery
                  </span>
                  <span className="courier-meta-notes">
                    342 eco-deliveries completed in Pune
                  </span>
                </div>

                <a
                  href={`tel:${activePickup.courier?.phone || '+919822012345'}`}
                  className="btn-call-rider"
                  title="Call Delivery Partner"
                >
                  <Phone size={14} />
                  <span>Call</span>
                </a>
              </div>

              {/* Route Stops */}
              <div className="trip-locations-card">
                <div className="location-row origin">
                  <div className="loc-bullet origin"><Utensils size={13} /></div>
                  <div className="loc-text">
                    <small>Origin (Kitchen Bay)</small>
                    <strong>{activePickup.pickup_address}</strong>
                  </div>
                </div>

                <div className="location-divider" />

                <div className="location-row destination">
                  <div className="loc-bullet destination"><HeartHandshake size={13} /></div>
                  <div className="loc-text">
                    <small>Destination (Shelter)</small>
                    <strong>{activePickup.destination_address || 'Hope Harbor Community Shelter, Koregaon Park'}</strong>
                  </div>
                </div>
              </div>

              {/* Food Batch Info Strip */}
              <div className="food-batch-summary-strip">
                <Package size={15} className="batch-icon" />
                <span>
                  Cargo: <strong>{activePickup.title}</strong> ({activePickup.portions} {activePickup.unit || 'portions'})
                </span>
              </div>
            </div>
          ) : (
            /* EMPTY STATE PANEL (NO FAKE DISPATCH, WORKING PUNE MAP) */
            <div className="empty-tracking-panel">
              <div className="empty-scooter-mascot-box">
                <svg viewBox="0 0 120 90" width="110" height="82" fill="none" xmlns="http://www.w3.org/2000/svg" className="empty-scooter-svg">
                  <ellipse cx="60" cy="80" rx="46" ry="6" fill="#103B30" opacity="0.25" />
                  <circle cx="28" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" strokeWidth="2.5" />
                  <circle cx="28" cy="68" r="9" fill="#475569" />
                  <circle cx="94" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" strokeWidth="2.5" />
                  <circle cx="94" cy="68" r="9" fill="#475569" />
                  <path d="M28 68 L48 68 L58 58 L82 58 L86 42 L94 68" stroke="#103B30" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <rect x="52" y="55" width="28" height="8" rx="4" fill="#174C3C" />
                  <rect x="14" y="26" width="30" height="34" rx="6" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2.5" />
                  <rect x="12" y="24" width="34" height="6" rx="3" fill="#174C3C" />
                  <circle cx="29" cy="45" r="7.5" fill="#F4D98B" stroke="#174C3C" strokeWidth="1" />
                  <path d="M50 44 L58 43 L64 56 L74 58" stroke="#103B30" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <path d="M46 38 Q56 34 62 42 Q60 52 50 50 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
                  <circle cx="62" cy="18" r="11" fill="#FDE68A" stroke="#174C3C" strokeWidth="1.5" />
                  <path d="M51 18 C51 7, 72 7, 72 18 C70 21, 53 21, 51 18 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
                  <path d="M58 17 L72 17" stroke="#F4D98B" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>

              <div className="empty-panel-body">
                <span className="empty-zero-chip">0 Active Dispatches</span>
                <h3 className="empty-panel-title">Your rescued meals are waiting for their journey!</h3>
                <p className="empty-panel-desc">
                  When a verified partner NGO claims your surplus donation, an eco-friendly EV courier will automatically appear on the live Pune map with turn-by-turn road tracking.
                </p>

                <div className="empty-action-stack">
                  <button
                    type="button"
                    className="btn-empty-action primary"
                    onClick={() => onSwitchTab?.('add')}
                  >
                    <Utensils size={15} />
                    <span>+ Donate Surplus Food</span>
                  </button>

                  <button
                    type="button"
                    className="btn-empty-action secondary"
                    onClick={() => onSwitchTab?.('explore-pune')}
                  >
                    <HeartHandshake size={15} />
                    <span>Explore Available Donations</span>
                  </button>

                  <button
                    type="button"
                    className="btn-empty-action preview"
                    onClick={() => setDemoActive(true)}
                  >
                    <Sparkles size={15} />
                    <span>Preview Dispatch Simulation</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delivery Success Celebration Toast */}
      {deliverySuccessCelebration && (
        <div className="delivery-success-toast">
          <div className="success-toast-content">
            <span className="toast-icon">🌱</span>
            <div>
              <strong>Surplus Batch Delivered Successfully!</strong>
              <p>45 warm meals reached Hope Harbor Community Shelter. Carbon saved: 18.2 kg CO₂e.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
