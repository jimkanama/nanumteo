import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MaterialCard from "@/components/material-card";
import MapComponent from "@/components/map-component";
import SearchFilters from "@/components/search-filters";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Filter, MapPin, List, Search } from "lucide-react";
import type { Material } from "@shared/schema";

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilters, setSearchFilters] = useState({
    category: "",
    location: "",
    radius: [10],
    condition: "",
    minQuantity: "",
    maxQuantity: "",
    dateRange: "",
    sortBy: "latest",
  });

  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("map");

  const { data: allMaterials = [], isLoading } = useQuery<Material[]>({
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
      if (searchFilters.radius && searchFilters.radius[0] !== 10) {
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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Search query is already being tracked by the useQuery dependency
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
            
            {/* Simple Search */}
            <div className="max-w-4xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    type="text"
                    placeholder="자재명, 카테고리, 위치로 검색하세요..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 h-12 text-base"
                  />
                </div>
                <Button type="submit" size="lg" className="px-8 font-semibold">
                  검색
                </Button>
              </form>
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
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                    className="lg:hidden"
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    필터
                  </Button>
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
                    materials={materials}
                    onMaterialRequest={handleMaterialRequest}
                    showLegend={true}
                    radius={searchFilters.radius[0]}
                    onRadiusChange={(radius) => setSearchFilters({
                      ...searchFilters,
                      radius: [radius]
                    })}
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
                          radius: [10],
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