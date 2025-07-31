import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Loader2, MapPin, Package, Factory, Home, TreePine, Box, Target, Navigation } from 'lucide-react';
import type { Material } from '@shared/schema';

interface MapComponentProps {
  materials: Material[];
  onMaterialRequest?: (materialId: string) => void;
  showLegend?: boolean;
  radius?: number;
  onRadiusChange?: (radius: number) => void;
}

interface LocationCoords {
  lat: number;
  lng: number;
}

export default function MapComponent({ 
  materials, 
  onMaterialRequest,
  showLegend = true,
  radius = 10,
  onRadiusChange
}: MapComponentProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [userLocation, setUserLocation] = useState<LocationCoords | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [searchRadius, setSearchRadius] = useState(radius);

  useEffect(() => {
    // Simulate loading time
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  // Get user's current location
  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setIsGettingLocation(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsGettingLocation(false);
          // Set default location (Seoul)
          setUserLocation({ lat: 37.5665, lng: 126.9780 });
        }
      );
    } else {
      setIsGettingLocation(false);
      // Set default location (Seoul)
      setUserLocation({ lat: 37.5665, lng: 126.9780 });
    }
  };

  // Calculate distance between two points (Haversine formula)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Filter materials by radius
  const getMaterialsInRadius = () => {
    if (!userLocation) return materials;
    
    return materials.filter(material => {
      if (!material.location) return true; // Show materials without location
      
      const distance = calculateDistance(
        userLocation.lat, 
        userLocation.lng,
        material.location.lat || 37.5665,
        material.location.lng || 126.9780
      );
      
      return distance <= searchRadius;
    });
  };

  const filteredMaterials = getMaterialsInRadius();

  const getCategoryIcon = (category: string) => {
    const icons = {
      "토목자재": Factory,
      "건축자재": Home,
      "인테리어자재": Package,
      "조경자재": TreePine,
      "기타": Box,
    };
    return icons[category as keyof typeof icons] || Box;
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      "토목자재": "bg-blue-600",
      "건축자재": "bg-gray-600", 
      "인테리어자재": "bg-orange-500",
      "조경자재": "bg-green-600",
      "기타": "bg-slate-500",
    };
    return colors[category as keyof typeof colors] || "bg-slate-500";
  };

  const getConditionText = (condition: string) => {
    const texts = {
      "new": "새제품",
      "used": "사용감",
      "repair_needed": "재가공 필요",
    };
    return texts[condition as keyof typeof texts] || condition;
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-50 rounded-lg">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-slate-600 font-medium">지도 로딩 중...</p>
          <p className="text-sm text-slate-500">자재 위치를 불러오고 있습니다</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg overflow-hidden border-2 border-slate-300">
      {/* Map Background with Roads and Geographic Features */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 30%, rgba(34, 197, 94, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 70%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 40% 80%, rgba(168, 85, 247, 0.1) 0%, transparent 50%),
            linear-gradient(45deg, rgba(148, 163, 184, 0.2) 1px, transparent 1px),
            linear-gradient(-45deg, rgba(148, 163, 184, 0.2) 1px, transparent 1px)
          `,
          backgroundSize: '200px 200px, 150px 150px, 180px 180px, 25px 25px, 25px 25px'
        }}
      />
      
      {/* Road Network Overlay */}
      <div className="absolute inset-0">
        <svg width="100%" height="100%" className="opacity-20">
          <defs>
            <pattern id="roads" patternUnits="userSpaceOnUse" width="100" height="100">
              <path d="M 0,50 L 100,50" stroke="#64748b" strokeWidth="2" strokeDasharray="5,5"/>
              <path d="M 50,0 L 50,100" stroke="#64748b" strokeWidth="2" strokeDasharray="5,5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#roads)"/>
          
          {/* Major Roads */}
          <path d="M 0,30 Q 200,30 400,80 T 800,50" stroke="#475569" strokeWidth="3" fill="none" opacity="0.3"/>
          <path d="M 100,0 Q 150,200 200,400 T 150,600" stroke="#475569" strokeWidth="3" fill="none" opacity="0.3"/>
          <path d="M 0,80 Q 300,60 600,90" stroke="#475569" strokeWidth="2" fill="none" opacity="0.3"/>
        </svg>
      </div>
      
      {/* Geographic Labels */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-4 left-1/4 text-xs text-slate-500 font-medium bg-white/60 px-2 py-1 rounded">
          강남구
        </div>
        <div className="absolute top-1/3 right-1/4 text-xs text-slate-500 font-medium bg-white/60 px-2 py-1 rounded">
          송파구
        </div>
        <div className="absolute bottom-1/3 left-1/3 text-xs text-slate-500 font-medium bg-white/60 px-2 py-1 rounded">
          서초구
        </div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-sm text-slate-600 font-semibold bg-white/80 px-3 py-2 rounded-lg shadow">
          🏙️ 서울시
        </div>
      </div>

      {/* User Location Marker */}
      {userLocation && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-lg animate-pulse">
            <div className="absolute inset-0 rounded-full bg-red-500 opacity-25 animate-ping"></div>
          </div>
          <div className="absolute top-6 left-1/2 transform -translate-x-1/2 text-xs font-medium text-red-600 whitespace-nowrap">
            내 위치
          </div>
        </div>
      )}

      {/* Radius Circle */}
      {userLocation && (
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 border-2 border-blue-300 border-dashed rounded-full opacity-30"
          style={{
            width: `${Math.min(searchRadius * 20, 300)}px`,
            height: `${Math.min(searchRadius * 20, 300)}px`
          }}
        />
      )}

      {/* Material Markers - Scattered across map like real locations */}
      <div className="absolute inset-0 p-6">
        {filteredMaterials.map((material, index) => {
          const Icon = getCategoryIcon(material.category);
          const colorClass = getCategoryColor(material.category);
          
          // Generate pseudo-random but consistent positions based on material ID
          const hash = material.id.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
          const x = (hash * 7) % 80 + 10; // 10-90% from left
          const y = (hash * 13) % 70 + 15; // 15-85% from top
          
          return (
            <div
              key={material.id}
              className="absolute group cursor-pointer transform transition-all duration-200 hover:scale-125 hover:z-30"
              style={{
                left: `${x}%`,
                top: `${y}%`,
              }}
              onClick={() => setSelectedMaterial(material)}
            >
              {/* Material Marker with Pin Style */}
              <div className="relative">
                <div className={`
                  ${colorClass} 
                  w-10 h-10 rounded-full 
                  flex items-center justify-center 
                  shadow-lg border-3 border-white
                  group-hover:shadow-2xl
                  transition-all duration-200
                  relative z-10
                `}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                
                {/* Pin Shadow */}
                <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-3 h-2 bg-black/20 rounded-full blur-sm"></div>
                
                {/* Connection Line to Ground */}
                <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-0.5 h-2 bg-slate-400"></div>
              </div>
              
              {/* Hover Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-xl">
                  <div className="font-medium">{material.name || material.title}</div>
                  <div className="text-gray-300">{material.category}</div>
                  <div className="text-yellow-300 text-xs mt-1">📍 클릭해서 자세히 보기</div>
                </div>
              </div>
              
              {/* Pulse Animation for New Materials */}
              {index < 3 && (
                <div className={`absolute inset-0 ${colorClass} rounded-full animate-ping opacity-20`}></div>
              )}
            </div>
          );
        })}
      </div>

      {/* Location Controls */}
      <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg border z-20 space-y-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={getCurrentLocation}
            disabled={isGettingLocation}
            className="flex-1"
          >
            {isGettingLocation ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Target className="w-4 h-4 mr-2" />
            )}
            내 위치
          </Button>
        </div>
        
        <div className="space-y-2">
          <Label className="text-sm font-medium">검색 반경: {searchRadius}km</Label>
          <Slider
            value={[searchRadius]}
            onValueChange={([value]) => {
              setSearchRadius(value);
              onRadiusChange?.(value);
            }}
            min={1}
            max={50}
            step={1}
            className="w-32"
          />
        </div>
        
        <div className="text-xs text-gray-500 pt-2 border-t">
          {userLocation ? (
            <>
              <div className="flex items-center gap-1 mb-1">
                <Navigation className="w-3 h-3" />
                위치 설정됨
              </div>
              <div>반경 내 {filteredMaterials.length}개 자재</div>
            </>
          ) : (
            <div>위치를 설정하면 주변 자재를 볼 수 있습니다</div>
          )}
        </div>
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg border z-20">
          <h4 className="font-semibold text-sm mb-3 text-gray-800">자재 분류</h4>
          <div className="space-y-2 text-xs">
            {[
              { category: "토목자재", icon: Factory },
              { category: "건축자재", icon: Home },
              { category: "인테리어자재", icon: Package },
              { category: "조경자재", icon: TreePine },
              { category: "기타", icon: Box },
            ].map(({ category, icon: Icon }) => (
              <div key={category} className="flex items-center gap-2">
                <div className={`w-4 h-4 ${getCategoryColor(category)} rounded-full flex items-center justify-center`}>
                  <Icon className="w-2.5 h-2.5 text-white" />
                </div>
                <span className="text-gray-700">{category}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t text-xs text-gray-500">
            총 {filteredMaterials.length}개 자재 표시
            {userLocation && materials.length !== filteredMaterials.length && (
              <div className="mt-1 text-gray-400">
                ({materials.length - filteredMaterials.length}개 범위 밖)
              </div>
            )}
          </div>
        </div>
      )}

      {/* Material Info Panel */}
      {selectedMaterial && (
        <div className="absolute top-4 left-4 z-20">
          <Card className="w-80 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">
                    {selectedMaterial.name || selectedMaterial.title}
                  </h3>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={`${getCategoryColor(selectedMaterial.category)} text-white text-xs`}>
                      {selectedMaterial.category}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {getConditionText(selectedMaterial.condition)}
                    </Badge>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedMaterial(null)}
                  className="h-6 w-6 p-0"
                >
                  ×
                </Button>
              </div>
              
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">수량:</span>
                  <span className="font-medium">{selectedMaterial.quantity}{selectedMaterial.unit || '개'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">규격:</span>
                  <span className="font-medium">{selectedMaterial.weight}kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">탄소절감:</span>
                  <span className="font-medium text-green-600">+{selectedMaterial.points}P</span>
                </div>
              </div>

              {selectedMaterial.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {selectedMaterial.description}
                </p>
              )}
              
              {onMaterialRequest && (
                <Button 
                  onClick={() => onMaterialRequest(selectedMaterial.id)}
                  className="w-full"
                  size="sm"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  자재 요청하기
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Empty State */}
      {filteredMaterials.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <MapPin className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">
              {materials.length === 0 ? '표시할 자재가 없습니다' : '반경 내 자재가 없습니다'}
            </h3>
            <p className="text-sm">
              {materials.length === 0 ? '검색 조건을 변경해보세요' : '검색 반경을 늘려보세요'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}