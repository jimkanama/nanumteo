import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MaterialCard from "@/components/material-card";
import MapComponent from "@/components/map-component";
import SmartSearch from "@/components/smart-search";
import SearchFilters from "@/components/search-filters";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Filter, MapPin, List } from "lucide-react";
import type { Material as DBMaterial } from "@shared/schema";

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilters, setSearchFilters] = useState({
    category: "",
    location: "",
    radius: [5],
    condition: "",
    minQuantity: "",
    maxQuantity: "",
    dateRange: "",
    sortBy: "latest",
  });

  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("map");

  const { data: allMaterials = [], isLoading } = useQuery<DBMaterial[]>({
    queryKey: ["/api/materials", searchQuery, searchFilters],
    queryFn: async () => {
      // Build query parameters
      const params = new URLSearchParams();
      
      if (searchQuery.trim()) {
        params.append("q", searchQuery);
      }
      
      if (searchFilters.category && searchFilters.category !== "all") {
        params.append("category", searchFilters.category);
      }
      if (searchFilters.condition) {
        params.append("condition", searchFilters.condition);
      }
      if (searchFilters.location) {
        params.append("location", searchFilters.location);
      }
      if (searchFilters.radius && searchFilters.radius[0] !== 5) {
        params.append("radius", searchFilters.radius[0].toString());
      }
      if (searchFilters.minQuantity) {
        params.append("minQuantity", searchFilters.minQuantity);
      }
      if (searchFilters.maxQuantity) {
        params.append("maxQuantity", searchFilters.maxQuantity);
      }
      if (searchFilters.dateRange) {
        params.append("dateRange", searchFilters.dateRange);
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

  // Use filtered materials from server
  const materials = allMaterials;

  const handleSearch = (query: string, filters?: any) => {
    setSearchQuery(query);
    if (filters) {
      setSearchFilters(prev => ({ ...prev, ...filters }));
    }
  };

  const handleFiltersChange = (newFilters: any) => {
    setSearchFilters(newFilters);
  };

  const handleMaterialRequest = (materialId: string) => {
    // Navigate to transport request page
    console.log("Request material:", materialId);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="flex-1">
        {/* Search Header */}  
        <section className="bg-white py-8 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-slate-800 mb-4">자재 찾기</h1>
              <p className="text-slate-600 max-w-2xl mx-auto">
                재사용 가능한 건설 자재를 찾아보세요. 지도에서 위치를 확인하고 필요한 자재를 요청할 수 있습니다.
              </p>
            </div>
            
            {/* Smart Search Bar */}
            <div className="max-w-4xl mx-auto">
              <SmartSearch
                onSearch={handleSearch}
                placeholder="자재명, 카테고리, 위치 검색..."
                showFilters={true}
              />
            </div>
          </div>
        </section>

        {/* Material Type Quick Filter */}
        <section className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700">자재 유형 선택</span>
                {searchFilters.category && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleFiltersChange({ ...searchFilters, category: "" })}
                    className="text-xs"
                  >
                    초기화
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={searchFilters.category === "" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "" })}
                  className="text-xs"
                >
                  전체
                </Button>
                <Button
                  variant={searchFilters.category === "토목자재" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "토목자재" })}
                  className="text-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-amber-400 mr-1"></div>
                  토목자재
                </Button>
                <Button
                  variant={searchFilters.category === "건축자재" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "건축자재" })}
                  className="text-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-blue-400 mr-1"></div>
                  건축자재
                </Button>
                <Button
                  variant={searchFilters.category === "인테리어자재" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "인테리어자재" })}
                  className="text-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-green-400 mr-1"></div>
                  인테리어자재
                </Button>
                <Button
                  variant={searchFilters.category === "조경자재" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "조경자재" })}
                  className="text-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-purple-400 mr-1"></div>
                  조경자재
                </Button>
                <Button
                  variant={searchFilters.category === "기타" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFiltersChange({ ...searchFilters, category: "기타" })}
                  className="text-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-slate-400 mr-1"></div>
                  기타
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters Sidebar */}
            {showFilters && (
              <div className="lg:w-80 flex-shrink-0">
                <SearchFilters
                  onFiltersChange={handleFiltersChange}
                  initialFilters={searchFilters}
                  isVisible={true}
                />
              </div>
            )}

            {/* Results */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-slate-800">
                    검색 결과 ({materials.length}건)
                  </h2>
                  {searchQuery && (
                    <p className="text-sm text-slate-600 mt-1">
                      &ldquo;{searchQuery}&rdquo; 검색 결과
                    </p>
                  )}
                </div>
                
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                    className="lg:hidden"
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    필터
                  </Button>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant={viewMode === "list" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setViewMode("list")}
                      >
                        <List className="w-4 h-4" />
                      </Button>
                      <span className="text-sm text-slate-500">리스트업</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant={viewMode === "map" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setViewMode("map")}
                      >
                        <MapPin className="w-4 h-4" />
                      </Button>
                      <span className="text-sm text-slate-500">지도보기</span>
                    </div>
                  </div>
                </div>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="bg-slate-200 rounded-lg h-64"></div>
                    </div>
                  ))}
                </div>
              ) : viewMode === "list" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {materials.map((material) => (
                    <MaterialCard
                      key={material.id}
                      material={material}
                      onRequest={() => handleMaterialRequest(material.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="h-[600px] rounded-lg overflow-hidden">
                  <MapComponent
                    materials={materials as any}
                    radius={searchFilters.radius[0]}
                    onRadiusChange={(radius) => handleFiltersChange({ ...searchFilters, radius: [radius] })}
                  />
                </div>
              )}

              {/* Empty State */}
              {!isLoading && materials.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12">
                    <Filter className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-800 mb-2">
                      검색 결과가 없습니다
                    </h3>
                    <p className="text-slate-600 mb-4">
                      다른 검색어나 필터를 사용해보세요.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchFilters({
                          category: "",
                          location: "",
                          radius: [5],
                          condition: "",
                          minQuantity: "",
                          maxQuantity: "",
                          dateRange: "",
                          sortBy: "latest",
                        });
                      }}
                    >
                      필터 초기화
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}