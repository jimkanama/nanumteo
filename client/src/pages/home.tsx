import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MaterialCard from "@/components/material-card";
import MapComponent from "@/components/map-component";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Filter, MapPin, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { formatCurrency } from "@/lib/currency";
import type { Material } from "@shared/schema";

export default function Home() {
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

  const [showFilters, setShowFilters] = useState(true);

  const { data: materials = [], isLoading } = useQuery<Material[]>({
    queryKey: ["/api/materials", searchFilters],
  });

  const { data: stats } = useQuery<{
    totalMaterials: number;
    carbonReduced: number;
    activeUsers: number;
    savedCost: number;
  }>({
    queryKey: ["/api/stats"],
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
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="eco-gradient text-white py-8 lg:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl lg:text-5xl font-bold mb-6">
                  건설 폐자재를<br />
                  <span className="text-green-100">이웃과 함께</span> 나누세요
                </h1>
                <p className="text-xl mb-8 text-green-100">
                  버려지는 자재를 필요한 곳에, 더 나은 건설 환경을 만드는 나눔 플랫폼
                </p>
              </div>
              
              {/* Infographic Section */}
              <div className="relative">
                <div className="p-8">
                  
                  {/* Main Stats Grid */}
                  <div className="grid grid-cols-2 gap-8">
                    {/* 나눔된 자재 */}
                    <div className="text-center group">
                      <div className="relative w-20 h-20 mx-auto mb-4 group-hover:scale-110 transition-transform">
                        {/* 3D Box Icon */}
                        <div className="relative w-full h-full">
                          {/* Front face */}
                          <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-green-600 rounded-lg shadow-lg transform rotate-12"></div>
                          {/* Top face */}
                          <div className="absolute top-1 left-1 w-full h-full bg-gradient-to-br from-green-300 to-green-500 rounded-lg shadow-lg transform -rotate-6"></div>
                          {/* Side face */}
                          <div className="absolute top-2 left-2 w-full h-full bg-gradient-to-br from-green-500 to-green-700 rounded-lg shadow-xl"></div>
                        </div>
                      </div>
                      <div className="text-4xl font-bold text-white mb-1 drop-shadow-lg">{Number(stats?.totalMaterials || 12847).toLocaleString()}</div>
                      <div className="text-green-100 text-sm font-medium">나눔된 자재</div>
                    </div>
                    
                    {/* 탄소절감 */}
                    <div className="text-center group">
                      <div className="relative w-20 h-20 mx-auto mb-4 group-hover:scale-110 transition-transform">
                        {/* 3D Leaf Icon */}
                        <div className="relative w-full h-full">
                          {/* Leaf body */}
                          <div className="absolute inset-2 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full shadow-lg transform rotate-45"></div>
                          {/* Leaf detail */}
                          <div className="absolute top-3 left-3 w-12 h-12 bg-gradient-to-br from-blue-300 to-blue-500 rounded-full shadow-lg transform rotate-12"></div>
                          {/* Stem */}
                          <div className="absolute bottom-2 left-1/2 w-1 h-6 bg-gradient-to-b from-green-400 to-green-600 transform -translate-x-1/2 rotate-12 shadow-lg"></div>
                        </div>
                      </div>
                      <div className="text-4xl font-bold text-white mb-1 drop-shadow-lg">{Number(stats?.carbonReduced || 2439).toLocaleString()}</div>
                      <div className="text-green-100 text-sm font-medium">탄소절감(톤)</div>
                    </div>
                    
                    {/* 활성 사용자 */}
                    <div className="text-center group">
                      <div className="relative w-20 h-20 mx-auto mb-4 group-hover:scale-110 transition-transform">
                        {/* 3D People Icon */}
                        <div className="relative w-full h-full">
                          {/* Person 1 */}
                          <div className="absolute top-2 left-2 w-6 h-6 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full shadow-lg"></div>
                          <div className="absolute top-8 left-1 w-8 h-10 bg-gradient-to-br from-purple-400 to-purple-600 rounded-lg shadow-lg"></div>
                          {/* Person 2 */}
                          <div className="absolute top-1 right-2 w-6 h-6 bg-gradient-to-br from-purple-300 to-purple-500 rounded-full shadow-lg transform scale-110"></div>
                          <div className="absolute top-7 right-1 w-8 h-10 bg-gradient-to-br from-purple-300 to-purple-500 rounded-lg shadow-lg transform scale-110"></div>
                        </div>
                      </div>
                      <div className="text-4xl font-bold text-white mb-1 drop-shadow-lg">{Number(stats?.activeUsers || 8521).toLocaleString()}</div>
                      <div className="text-green-100 text-sm font-medium">활성 사용자</div>
                    </div>
                    
                    {/* 절약된 비용 */}
                    <div className="text-center group">
                      <div className="relative w-20 h-20 mx-auto mb-4 group-hover:scale-110 transition-transform">
                        {/* 3D Money Icon */}
                        <div className="relative w-full h-full">
                          {/* Coin stack */}
                          <div className="absolute bottom-2 left-4 w-12 h-3 bg-gradient-to-br from-yellow-600 to-yellow-800 rounded-full shadow-lg"></div>
                          <div className="absolute bottom-3 left-4 w-12 h-3 bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-full shadow-lg"></div>
                          <div className="absolute bottom-4 left-4 w-12 h-3 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-lg"></div>
                          <div className="absolute bottom-5 left-4 w-12 h-3 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full shadow-lg"></div>
                          {/* Dollar symbol */}
                          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-yellow-300 text-xl font-bold drop-shadow-lg">₩</div>
                        </div>
                      </div>
                      <div className="text-4xl font-bold text-white mb-1 drop-shadow-lg">{formatCurrency(20400000000)}</div>
                      <div className="text-green-100 text-sm font-medium">절약된 비용</div>
                    </div>
                  </div>
                  
                  {/* Bottom Impact Statement */}
                  <div className="mt-8 pt-6">
                    <div className="text-center">
                      <div className="text-green-100 text-sm mb-3 font-medium">지구를 위한 우리의 노력</div>
                      <div className="flex justify-center items-center space-x-6 text-white">
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center shadow-lg">
                            <div className="text-white text-xs font-bold">♻</div>
                          </div>
                          <span className="text-sm font-medium">순환경제</span>
                        </div>
                        <div className="w-1 h-1 bg-white/70 rounded-full"></div>
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                            <div className="text-white text-xs font-bold">🌍</div>
                          </div>
                          <span className="text-sm font-medium">지속가능성</span>
                        </div>
                        <div className="w-1 h-1 bg-white/70 rounded-full"></div>
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
                            <div className="text-white text-xs font-bold">⚡</div>
                          </div>
                          <span className="text-sm font-medium">에너지절약</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>



        {/* Search Section */}
        <section className="py-8 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800 mb-4">폐자재 찾기</h2>
              <p className="text-xl text-slate-600">필요한 건설 자재를 가까운 거리에서 찾아보세요</p>
            </div>
            
            <Card className="bg-white shadow-lg border relative z-20">
              <CardContent className="p-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                  <div className="relative z-30">
                    <label className="block text-sm font-medium text-slate-700 mb-3">자재 종류</label>
                    <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, category: value }))}>
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="전체 자재" />
                      </SelectTrigger>
                      <SelectContent className="z-50">
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="목재">목재</SelectItem>
                        <SelectItem value="철근/철골">철근/철골</SelectItem>
                        <SelectItem value="벽돌/블록">벽돌/블록</SelectItem>
                        <SelectItem value="타일/석재">타일/석재</SelectItem>
                        <SelectItem value="보온재">보온재</SelectItem>
                        <SelectItem value="기타">기타</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="relative z-30">
                    <label className="block text-sm font-medium text-slate-700 mb-3">검색 반경</label>
                    <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, radius: parseInt(value) }))}>
                      <SelectTrigger className="h-12">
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
                </div>
                <Button
                  onClick={handleSearch}
                  className="w-full h-12 bg-primary text-white hover:bg-green-600 text-lg font-semibold"
                >
                  <Search className="w-5 h-5 mr-3" />
                  폐자재 찾기
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Map and Filters Section */}
        <section className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              
              {/* Filters Sidebar */}
              <div className="lg:col-span-1">
                <div className="space-y-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    필터 {showFilters ? "숨기기" : "보기"}
                  </Button>
                  
                  {showFilters && (
                    <Card className="sticky top-24">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-4">필터</h3>
                        
                        <div className="space-y-6">
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">자재 상태</label>
                            <div className="space-y-2">
                              {[
                                { value: "new", label: "새 제품" },
                                { value: "used", label: "사용감 있음" },
                                { value: "waste", label: "폐자재" },
                              ].map((condition) => (
                                <div key={condition.value} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={condition.value}
                                    checked={searchFilters.condition.includes(condition.value)}
                                    onCheckedChange={(checked) => 
                                      handleConditionChange(condition.value, checked as boolean)
                                    }
                                  />
                                  <label htmlFor={condition.value} className="text-sm">
                                    {condition.label}
                                  </label>
                                </div>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">수량 범위 (kg)</label>
                            <div className="grid grid-cols-2 gap-2">
                              <Input
                                type="number"
                                placeholder="최소"
                                value={searchFilters.minQuantity}
                                onChange={(e) => setSearchFilters(prev => ({ ...prev, minQuantity: e.target.value }))}
                              />
                              <Input
                                type="number"
                                placeholder="최대"
                                value={searchFilters.maxQuantity}
                                onChange={(e) => setSearchFilters(prev => ({ ...prev, maxQuantity: e.target.value }))}
                              />
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">등록일</label>
                            <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, dateRange: value }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="전체" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="today">오늘</SelectItem>
                                <SelectItem value="week">1주일</SelectItem>
                                <SelectItem value="month">1개월</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <Button
                            variant="outline"
                            className="w-full"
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
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
              
              {/* Map and Results */}
              <div className="lg:col-span-3">
                {/* Map Container */}
                <div className="mb-6 relative z-10">
                  <MapComponent
                    materials={materials}
                    radius={searchFilters.radius}
                    onRadiusChange={(radius) => setSearchFilters(prev => ({ ...prev, radius }))}
                    onMaterialSelect={(material) => console.log("Selected material:", material)}
                  />
                </div>
                
                {/* Results Header */}
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">
                    검색 결과 <span className="text-primary">{materials.length.toLocaleString()}</span>건
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-slate-600">정렬:</span>
                    <Select onValueChange={(value) => setSearchFilters(prev => ({ ...prev, sortBy: value }))}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="최신순" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="latest">최신순</SelectItem>
                        <SelectItem value="distance">거리순</SelectItem>
                        <SelectItem value="quantity">수량순</SelectItem>
                        <SelectItem value="rating">평점순</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Material Listing Grid */}
                {isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[...Array(4)].map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <div className="h-48 bg-slate-200 rounded-t-lg"></div>
                        <CardContent className="p-4 space-y-3">
                          <div className="h-4 bg-slate-200 rounded"></div>
                          <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                          <div className="grid grid-cols-3 gap-3">
                            {[...Array(3)].map((_, j) => (
                              <div key={j} className="h-8 bg-slate-200 rounded"></div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : materials.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <div className="text-slate-400 mb-4">
                        <Search className="w-16 h-16 mx-auto" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-600 mb-2">
                        검색 결과가 없습니다
                      </h3>
                      <p className="text-slate-500 mb-4">
                        검색 조건을 변경하거나 새로운 폐자재를 등록해보세요
                      </p>
                      <Link href="/upload">
                        <Button className="bg-primary text-white hover:bg-green-600">
                          <Plus className="w-4 h-4 mr-2" />
                          폐자재 등록하기
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {materials.map((material) => (
                      <MaterialCard
                        key={material.id}
                        material={material}
                        onRequest={handleMaterialRequest}
                      />
                    ))}
                  </div>
                )}
                
                {/* Load More Button */}
                {materials.length > 0 && (
                  <div className="text-center mt-8">
                    <Button variant="outline">
                      더 보기
                      <svg className="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-800 mb-4">나눔터와 함께하는 3단계</h2>
              <p className="text-xl text-slate-600">간단한 과정으로 환경을 지키고 포인트도 받으세요</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586l-.293-.293A1 1 0 0013.414 4H6.586a1 1 0 00-.707.293L5.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">1. 폐자재 등록</h3>
                <p className="text-slate-600 mb-4">현장에서 사진을 촬영하거나 업로드하고 자재 정보를 입력하세요</p>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600">포함 정보</div>
                  <div className="text-sm font-medium">무게 • 부피 • 종류 • 상태</div>
                </div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                    <path d="M3 4a1 1 0 00-1 1v1a1 1 0 001 1h1l.94 4.7a1 1 0 00.98.8h8.16a1 1 0 00.98-.8L15 7h1a1 1 0 001-1V5a1 1 0 00-1-1H3z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">2. 운반 서비스</h3>
                <p className="text-slate-600 mb-4">플랫폼에서 제공하는 다양한 크기의 화물차로 안전하게 운반</p>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600">거리별 요금</div>
                  <div className="text-sm font-medium">5km 이내: 3만원부터</div>
                </div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">3. 탄소절감 포인트</h3>
                <p className="text-slate-600 mb-4">나눔 완료 시 탄소절감량에 따라 포인트를 적립하고 다양한 혜택을 누리세요</p>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600">포인트 사용처</div>
                  <div className="text-sm font-medium">상품권 • 기부 • 쇼핑</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Floating Action Button (Mobile) */}
      <Link href="/upload">
        <Button
          size="icon"
          className="fixed bottom-6 right-6 md:hidden w-14 h-14 bg-primary text-white rounded-full shadow-lg hover:bg-green-600"
        >
          <Plus className="w-6 h-6" />
        </Button>
      </Link>

      <Footer />
    </div>
  );
}
