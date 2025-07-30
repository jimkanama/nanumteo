import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Navigation } from "lucide-react";
import type { Material } from "@shared/schema";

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

  // Mock map implementation - in production, integrate with Google Maps or similar
  useEffect(() => {
    if (!mapRef.current) return;

    // This would be replaced with actual map initialization
    console.log("Initializing map with center:", center, "materials:", materials.length);
  }, [center, materials]);

  const handleZoomIn = () => {
    console.log("Zoom in");
  };

  const handleZoomOut = () => {
    console.log("Zoom out");
  };

  const handleLocateMe = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log("User location:", { lat: latitude, lng: longitude });
          // Update map center
        },
        (error) => {
          console.error("Geolocation error:", error);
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
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* Overlay for map styling */}
        <div className="absolute inset-0 bg-black/20"></div>
        
        {/* Map placeholder content */}
        <div className="relative z-10 h-full flex items-center justify-center text-white text-center">
          <div>
            <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <p className="text-lg font-medium">지도 API 통합 영역</p>
            <p className="text-sm opacity-90">실시간 폐자재 위치 표시</p>
          </div>
        </div>

        {/* Mock material markers */}
        {materials.slice(0, 5).map((material, index) => (
          <button
            key={material.id}
            className="absolute w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg animate-bounce hover:scale-110 transition-transform"
            style={{
              top: `${20 + index * 15}%`,
              left: `${30 + index * 10}%`,
              animationDelay: `${index * 0.2}s`,
            }}
            onClick={() => {
              setSelectedMaterial(material);
              onMaterialSelect?.(material);
            }}
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
            </svg>
          </button>
        ))}
      </div>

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
