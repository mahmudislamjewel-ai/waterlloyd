import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { SensorData } from '../types';

interface MapProps {
  data: SensorData | null;
}

const MapUpdater = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export default function Map({ data }: MapProps) {
  const defaultCenter: [number, number] = [23.8103, 90.4125]; // Dhaka Adamjee Cantonment College
  const center: [number, number] = data ? [data.lat, data.lng] : defaultCenter;

  const getColorHex = (color: string) => {
    switch (color) {
      case 'blue': return '#3b82f6';
      case 'green': return '#22c55e';
      case 'yellow': return '#eab308';
      case 'orange': return '#f97316';
      case 'red': return '#ef4444';
      default: return '#3b82f6';
    }
  };

  return (
    <div className="h-[400px] w-full rounded-xl overflow-hidden shadow-lg border border-gray-200">
      <MapContainer center={center} zoom={15} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater center={center} />
        {data && (
          <CircleMarker
            center={center}
            pathOptions={{ color: getColorHex(data.color), fillColor: getColorHex(data.color), fillOpacity: 0.7 }}
            radius={20}
          >
            <Popup>
              <div className="text-center">
                <h3 className="font-bold text-lg mb-1">Water Quality</h3>
                <p className="font-semibold" style={{ color: getColorHex(data.color) }}>{data.level}</p>
                <p>Score: {data.score}/100</p>
              </div>
            </Popup>
          </CircleMarker>
        )}
      </MapContainer>
    </div>
  );
}
