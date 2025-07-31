import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MaterialCard from "@/components/material-card";
import MapComponent from "@/components/map-component";
import { ProtectedRoute } from "@/components/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, MapPin, List } from "lucide-react";
import type { Material } from "@shared/schema";

export default function SearchPage() {
  const [searchFilters, setSearchFilters] = useState({
    category: "",
    location: "",
    radius: 5,
    condition: [] as string[],
    minQuantity: "",
    maxQuantity: "",
    dateRange: "",
    sortBy: "latest",
  });

  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("map");

  // Function to calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const { data: allMaterials = [], isLoading } = useQuery<Material[]>({
    queryKey: ["/api/materials", searchFilters],
    queryFn: async () => {
      // Build query parameters
      const params = new URLSearchParams();
      
      if (searchFilters.category && searchFilters.category !== "all") {
        params.append("category", searchFilters.category);
      }
      if (searchFilters.condition.length > 0) {
        params.append("condition", searchFilters.condition.join(","));
      }
      if (searchFilters.minQuantity) {
        params.append("minQuantity", searchFilters.minQuantity);
      }
      if (searchFilters.maxQuantity) {
        params.append("maxQuantity", searchFilters.maxQuantity);
      }
      if (searchFilters.sortBy) {
        params.append("sortBy", searchFilters.sortBy);
      }
      
      const url = `/api/materials${params.toString() ? `?${params.toString()}` : ''}`;
      console.log('Fetching materials from:', url);
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch materials');
      }
      return response.json();
    },
  });

  // Filter materials by radius from Seoul center (default location)
  const materials = allMaterials.filter(material => {
    if (!material.location || typeof material.location.lat !== 'number' || typeof material.location.lng !== 'number') {
      return false;
    }
    
    // Default center point (Seoul City Hall)
    const centerLat = 37.5665;
    const centerLng = 126.9780;
    
    const distance = calculateDistance(
      centerLat,
      centerLng,
      material.location.lat,
      material.location.lng
    );
    
    return distance <= searchFilters.radius;
  });

  const handleSearch = () => {
    // Search logic is handled by the query key change
  };

  const handleMaterialRequest = (materialId: string) => {
    // Navigate to transport request page
    console.log("Request material:", materialId);
  };

  const handleConditionChange = (condition: string, checked: boolean) => {
    setSearchFilters(prev => ({
      ...prev,
      condition: checked
        ? [...prev.condition, condition]
        : prev.condition.filter(c => c !== condition)
    }));
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <Header />
        
        <main className="flex-1">
          {/* Search Header */}  
          <section className="bg-white py-8 border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-slate-800 mb-4">폐자재 찾기</h1>
                <p className="text-xl text-slate-600">필요한 건설 자재를 가까운 거리에서 찾아보세요</p>
              </div>

              {/* Search Controls */}
              <Card className="bg-white shadow-lg border relative z-20">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                  <div className="relative z-30">
                    <label className="block text-sm font-medium text-slate-700 mb-2">자재 종류</label>
                    <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, category: value }))}>
                      <SelectTrigger>
                        <Search className="w-4 h-4" />
                        <SelectValue placeholder="전체 자재" />
                      </SelectTrigger>
                      <SelectContent className="z-50">
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="토목자재">토목자재</SelectItem>
                        <SelectItem value="건축자재">건축자재</SelectItem>
                        <SelectItem value="인테리어자재">인테리어자재</SelectItem>
                        <SelectItem value="조경자재">조경자재</SelectItem>
                        <SelectItem value="기타">기타</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="relative z-30">
                    <label className="block text-sm font-medium text-slate-700 mb-2">검색 반경</label>
                    <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, radius: parseInt(value) }))}>
                      <SelectTrigger>
                        <MapPin className="w-4 h-4" />
                        <SelectValue placeholder="5km 이내" />
                      </SelectTrigger>
                      <SelectContent className="z-50">
                        <SelectItem value="5">5km</SelectItem>
                        <SelectItem value="10">10km</SelectItem>
                        <SelectItem value="20">20km</SelectItem>
                        <SelectItem value="30">30km</SelectItem>
                        <SelectItem value="50">50km</SelectItem>
                        <SelectItem value="100">100km</SelectItem>
                        <SelectItem value="200">200km</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">위치</label>
                    <Input
                      placeholder="지역, 주소 검색"
                      value={searchFilters.location}
                      onChange={(e) => setSearchFilters(prev => ({ ...prev, location: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    상세 필터
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant={viewMode === "list" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("list")}
                    >
                      <List className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={viewMode === "map" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("map")}
                    >
                      <MapPin className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Advanced Filters */}
                {showFilters && (
                  <div className="mt-6 pt-6 border-t space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-3">자재 상태</label>
                      <div className="flex flex-wrap gap-4">
                        {["새제품", "사용감있음", "폐자재"].map((condition) => (
                          <div key={condition} className="flex items-center space-x-2">
                            <Checkbox
                              id={`condition-${condition}`}
                              checked={searchFilters.condition.includes(condition)}
                              onCheckedChange={(checked) => handleConditionChange(condition, checked as boolean)}
                            />
                            <label htmlFor={`condition-${condition}`} className="text-sm text-slate-700">
                              {condition}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">최소 수량</label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={searchFilters.minQuantity}
                          onChange={(e) => setSearchFilters(prev => ({ ...prev, minQuantity: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">최대 수량</label>
                        <Input
                          type="number"
                          placeholder="999"
                          value={searchFilters.maxQuantity}
                          onChange={(e) => setSearchFilters(prev => ({ ...prev, maxQuantity: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">정렬</label>
                        <Select 
                          value={searchFilters.sortBy} 
                          onValueChange={(value) => setSearchFilters(prev => ({ ...prev, sortBy: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="latest">최신순</SelectItem>
                            <SelectItem value="distance">거리순</SelectItem>
                            <SelectItem value="carbon">탄소절감순</SelectItem>
                            <SelectItem value="points">포인트순</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Search Results */}
        <section className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold text-slate-800">
                  검색 결과 ({materials.length}개)
                </h2>
                {searchFilters.condition.length > 0 && (
                  <div className="flex gap-2">
                    {searchFilters.condition.map((condition) => (
                      <Badge key={condition} variant="secondary">
                        {condition}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {viewMode === "map" ? (
              <div className="space-y-6">
                {/* Map Container */}
                <div className="relative z-10">
                  <MapComponent
                    materials={materials}
                    radius={searchFilters.radius}
                    onRadiusChange={(radius) => setSearchFilters(prev => ({ ...prev, radius }))}
                    onMaterialSelect={(material) => console.log("Selected material:", material)}
                  />
                </div>
                
                {/* Map Legend */}
                <Card className="bg-white shadow-lg">
                  <CardContent className="p-6">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      지도 범례
                    </h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          <div style={{
                            background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
                            width: '16px',
                            height: '20px',
                            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                            border: '2px solid white',
                            boxShadow: '0 2px 6px rgba(139, 92, 246, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '8px'
                          }}>🏗️</div>
                        </div>
                        <span className="font-medium">토목자재</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          <div style={{
                            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                            width: '16px',
                            height: '20px',
                            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                            border: '2px solid white',
                            boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '8px'
                          }}>🧱</div>
                        </div>
                        <span className="font-medium">건축자재</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          <div style={{
                            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                            width: '16px',
                            height: '20px',
                            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                            border: '2px solid white',
                            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '8px'
                          }}>🎨</div>
                        </div>
                        <span className="font-medium">인테리어자재</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          <div style={{
                            background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
                            width: '16px',
                            height: '20px',
                            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                            border: '2px solid white',
                            boxShadow: '0 2px 6px rgba(59, 130, 246, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '8px'
                          }}>🌿</div>
                        </div>
                        <span className="font-medium">조경자재</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          <div style={{
                            background: 'linear-gradient(135deg, #9370DB 0%, #7C3AED 100%)',
                            width: '16px',
                            height: '20px',
                            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                            border: '2px solid white',
                            boxShadow: '0 2px 6px rgba(147, 112, 219, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '8px'
                          }}>📦</div>
                        </div>
                        <span className="font-medium">기타</span>
                      </div>
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <p className="text-xs text-slate-600 flex items-center gap-1">
                        💡 <span>마커를 클릭하면 폐자재의 상세 정보를 확인할 수 있습니다</span>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <>
                {isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="bg-slate-200 rounded-lg h-64"></div>
                      </div>
                    ))}
                  </div>
                ) : materials.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {materials.map((material) => (
                      <MaterialCard
                        key={material.id}
                        material={material}
                        onRequest={() => handleMaterialRequest(material.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-slate-600 mb-2">
                      검색 결과가 없습니다
                    </h3>
                    <p className="text-slate-500 mb-6">
                      다른 검색 조건을 시도해보세요
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => setSearchFilters({
                        category: "",
                        location: "",
                        radius: 5,
                        condition: [],
                        minQuantity: "",
                        maxQuantity: "",
                        dateRange: "",
                        sortBy: "latest",
                      })}
                    >
                      필터 초기화
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
        </main>

        <Footer />
      </div>
    </ProtectedRoute>
  );
}