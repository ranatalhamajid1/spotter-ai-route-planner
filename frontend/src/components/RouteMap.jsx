import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { motion } from 'framer-motion';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

const createCustomIcon = (emoji, color, size = 36) => {
  return L.divIcon({
    className: 'custom-icon',
    html: `<div style="
      background: ${color};
      width: ${size}px;
      height: ${size}px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: ${size * 0.45}px;
      border: 2.5px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.1);
      transition: transform 0.2s;
    ">${emoji}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

const originIcon  = createCustomIcon('📍', '#10B981');
const pickupIcon  = createCustomIcon('🚛', '#2563EB');
const dropoffIcon = createCustomIcon('🏁', '#EF4444');
const fuelIcon    = createCustomIcon('⛽', '#F59E0B', 30);
const restIcon    = createCustomIcon('💤', '#8B5CF6', 30);
const truckIcon   = createCustomIcon('🚛', '#0EA5E9', 40);

const FitBounds = ({ bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [bounds, map]);
  return null;
};

const TruckMarker = ({ geometry, progress }) => {
  if (!geometry || geometry.length === 0 || progress === undefined) return null;
  const index = Math.min(Math.floor(progress * (geometry.length - 1)), geometry.length - 1);
  const position = geometry[index];
  return <Marker position={position} icon={truckIcon} zIndexOffset={1000} />;
};

const PopupContent = ({ title, subtitle, color }) => (
  <div className="p-3 min-w-[160px]">
    <div className="flex items-center gap-2 mb-1">
      <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      <span className="text-xs font-bold text-[var(--color-text)] uppercase tracking-wider">{title}</span>
    </div>
    <p className="text-sm text-[var(--color-muted)] leading-relaxed">{subtitle}</p>
  </div>
);

const RouteMap = ({ tripData, replayProgress = 1.0 }) => {
  if (!tripData || !tripData.route) {
    return (
      <div className="h-[420px] rounded-2xl skeleton flex items-center justify-center">
        <div className="text-[var(--color-muted)] text-sm font-medium">Loading map...</div>
      </div>
    );
  }

  const { route, fuel_stops, rest_stops } = tripData;
  const bounds = L.latLngBounds(route.geometry);

  // Determine if dark mode is active
  const isDark = document.documentElement.classList.contains('dark');
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="h-[420px] rounded-2xl overflow-hidden border border-[var(--color-border)] shadow-card relative"
    >
      <MapContainer className="h-full w-full" zoomControl={true} attributionControl={false}>
        <TileLayer
          url={tileUrl}
          attribution="&copy; OpenStreetMap contributors &copy; CARTO"
        />
        <FitBounds bounds={bounds} />

        {/* Route line with glow effect */}
        <Polyline
          positions={route.geometry}
          pathOptions={{
            color: '#0EA5E9',
            weight: 4,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round',
          }}
        />
        {/* Glow underlayer */}
        <Polyline
          positions={route.geometry}
          pathOptions={{
            color: '#0EA5E9',
            weight: 10,
            opacity: 0.15,
            lineCap: 'round',
            lineJoin: 'round',
          }}
        />

        {/* Origin */}
        {route.origin && (
          <Marker position={[route.origin.lat, route.origin.lon]} icon={originIcon}>
            <Popup>
              <PopupContent title="Origin" subtitle={route.origin.display_name} color="#10B981" />
            </Popup>
          </Marker>
        )}

        {/* Pickup */}
        {route.pickup && (
          <Marker position={[route.pickup.lat, route.pickup.lon]} icon={pickupIcon}>
            <Popup>
              <PopupContent title="Pickup" subtitle={route.pickup.display_name} color="#2563EB" />
            </Popup>
          </Marker>
        )}

        {/* Dropoff */}
        {route.dropoff && (
          <Marker position={[route.dropoff.lat, route.dropoff.lon]} icon={dropoffIcon}>
            <Popup>
              <PopupContent title="Dropoff" subtitle={route.dropoff.display_name} color="#EF4444" />
            </Popup>
          </Marker>
        )}

        {/* Fuel Stops */}
        {fuel_stops?.map((stop, i) => (
          <Marker key={`fuel-${i}`} position={[stop.lat, stop.lon]} icon={fuelIcon}>
            <Popup>
              <PopupContent title="Fuel Stop" subtitle={`${stop.location} · ${stop.estimated_time}`} color="#F59E0B" />
            </Popup>
          </Marker>
        ))}

        {/* Rest Stops */}
        {rest_stops?.map((stop, i) => (
          <Marker key={`rest-${i}`} position={[stop.lat, stop.lon]} icon={restIcon}>
            <Popup>
              <PopupContent title="Rest Stop" subtitle={`${stop.location} · ${stop.estimated_time}`} color="#8B5CF6" />
            </Popup>
          </Marker>
        ))}

        {/* Animated Truck */}
        <TruckMarker geometry={route.geometry} progress={replayProgress} />
      </MapContainer>
    </motion.div>
  );
};

export default RouteMap;
