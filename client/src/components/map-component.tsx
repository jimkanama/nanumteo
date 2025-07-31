import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { Material } from '@shared/schema';

interface MapComponentProps {
  materials: Material[];
  onMaterialRequest?: (materialId: string) => void;
  showLegend?: boolean;
}

export default function MapComponent({ 
  materials, 
  onMaterialRequest,
  showLegend = true
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map
    const initializeMap = () => {
      // Simple map placeholder for now to avoid complex Leaflet integration
      if (mapRef.current) {
        mapRef.current.innerHTML = `
          <div style="
            width: 100%;
            height: 100%;
            background: linear-gradient(45deg, #f0f9ff 0%, #e0f2fe 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            border-radius: 8px;
            border: 2px dashed #0ea5e9;
          ">
            <div style="text-align: center; color: #0369a1;">
              <div style="font-size: 48px; margin-bottom: 16px;">🗺️</div>
              <div style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">지도 보기</div>
              <div style="font-size: 14px;">총 ${materials.length}개의 자재가 있습니다</div>
            </div>
          </div>
        `;
      }
      setIsLoading(false);
    };

    setTimeout(initializeMap, 500);
  }, [materials]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-2 text-slate-600">지도 로딩 중...</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <div ref={mapRef} className="w-full h-full" />
      
      {showLegend && (
        <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-md border z-10">
          <h4 className="font-semibold text-sm mb-3">범례</h4>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
              <span>토목자재</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-600 rounded-full"></div>
              <span>건축자재</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>인테리어자재</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-600 rounded-full"></div>
              <span>조경자재</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
              <span>기타</span>
            </div>
          </div>
        </div>
      )}
      
      {materials.length > 0 && onMaterialRequest && (
        <div className="absolute bottom-4 left-4 bg-white p-3 rounded-lg shadow-md border z-10">
          <Button 
            onClick={() => onMaterialRequest(materials[0].id)}
            size="sm"
            className="text-xs"
          >
            자재 요청
          </Button>
        </div>
      )}
    </div>
  );
}