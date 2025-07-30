import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Navigation } from "lucide-react";
import type { Material } from "@shared/schema";

// Leaflet 타입 선언
declare global {
  interface Window {
    L: any;
  }
}

interface MapComponentProps {
  materials: Material[];
  center?: { lat: number; lng: number };
  radius?: number;
  onRadiusChange?: (radius: number) => void;
  onMaterialSelect?: (material: Material) => void;
}

export default function MapComponent({
  materials,
  center = { lat: 37.5665, lng: 126.9780 }, // Default to Seoul
  radius = 5,
  onRadiusChange,
  onMaterialSelect,
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || !window.L || mapInstanceRef.current) return;

    // Create map instance
    const mapInstance = window.L.map(mapRef.current).setView([center.lat, center.lng], 12);

    // Add tile layer (OpenStreetMap)
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(mapInstance);

    mapInstanceRef.current = mapInstance;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update materials markers when materials change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapInstanceRef.current.removeLayer(marker);
    });
    markersRef.current = [];

    // Create sample locations for demo (since we don't have real coordinates)
    const sampleLocations = [
      { lat: 37.5665, lng: 126.9780 }, // 서울시청
      { lat: 37.5563, lng: 126.9723 }, // 남산
      { lat: 37.5797, lng: 126.9770 }, // 경복궁
      { lat: 37.5507, lng: 126.9882 }, // 한강공원
      { lat: 37.5219, lng: 126.9245 }, // 여의도
    ];

    // Add markers for materials
    materials.slice(0, 5).forEach((material, index) => {
      const location = sampleLocations[index] || sampleLocations[0];
      
      // Simple marker with custom styling
      const marker = window.L.circleMarker([location.lat, location.lng], {
        radius: 12,
        fillColor: '#16a34a',
        color: 'white',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
      }).addTo(mapInstanceRef.current);

      // Add popup with material info
      const popupContent = `
        <div style="min-width: 200px;">
          <h4 style="margin: 0 0 8px 0; font-weight: bold;">${material.title || '폐자재'}</h4>
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #666;">${material.description || '건설 폐자재'}</p>
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
            <span>${material.weight || 100}kg • ${material.volume || 1}m³</span>
            <span style="color: #16a34a; font-weight: bold;">+${material.points || 10}P</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        setSelectedMaterial(material);
        onMaterialSelect?.(material);
      });

      markersRef.current.push(marker);
    });
  }, [materials]);

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() - 1);
    }
  };

  const handleLocateMe = () => {
    if ("geolocation" in navigator && mapInstanceRef.current) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          mapInstanceRef.current.setView([latitude, longitude], 15);
          
          // Add a marker for user location
          const userMarker = window.L.circleMarker([latitude, longitude], {
            radius: 8,
            fillColor: '#3b82f6',
            color: 'white',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.8
          }).addTo(mapInstanceRef.current);
          
          userMarker.bindPopup("현재 위치").openPopup();
        },
        (error) => {
          console.error("Geolocation error:", error);
          alert("위치 정보를 가져올 수 없습니다.");
        }
      );
    }
  };

  const handleRadiusIncrease = () => {
    const newRadius = Math.min(radius + 5, 50);
    onRadiusChange?.(newRadius);
  };

  const handleRadiusDecrease = () => {
    const newRadius = Math.max(radius - 5, 1);
    onRadiusChange?.(newRadius);
  };

  return (
    <div className="relative w-full h-96 bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
      {/* Map container */}
      <div
        ref={mapRef}
        className="w-full h-full"
        id="map"
      />

      {/* Map controls */}
      <div className="absolute top-4 right-4 space-y-2">
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={handleZoomIn}
        >
          <Plus className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={handleZoomOut}
        >
          <Minus className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={handleLocateMe}
        >
          <Navigation className="w-4 h-4" />
        </Button>
      </div>

      {/* Radius controls */}
      <div className="absolute bottom-4 left-4 flex items-center space-x-2">
        <Badge variant="secondary" className="bg-white px-3 py-2 shadow-md">
          <span className="text-sm text-slate-600">
            반경: <span className="font-medium text-primary">{radius}km</span>
          </span>
        </Badge>
        <div className="flex space-x-1">
          <Button
            size="sm"
            variant="secondary"
            className="h-6 w-6 p-0 bg-white shadow-md"
            onClick={handleRadiusDecrease}
          >
            <Minus className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-6 w-6 p-0 bg-white shadow-md"
            onClick={handleRadiusIncrease}
          >
            <Plus className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Material popup */}
      {selectedMaterial && (
        <div className="absolute bottom-16 left-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-semibold text-slate-800">{selectedMaterial.title}</h4>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0"
              onClick={() => setSelectedMaterial(null)}
            >
              ×
            </Button>
          </div>
          <p className="text-sm text-slate-600 mb-2">{selectedMaterial.description}</p>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">{selectedMaterial.weight}kg • {selectedMaterial.volume}m³</span>
            <span className="text-primary font-medium">+{selectedMaterial.points}P</span>
          </div>
        </div>
      )}
    </div>
  );
}
