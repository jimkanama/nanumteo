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
import { Link, useLocation } from "wouter";
import { formatCurrency } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import type { Material } from "@shared/schema";

export default function Home() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, user } = useAuth();
  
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

  const { data: stats } = useQuery<{
    totalMaterials: number;
    carbonReduced: number;
    activeUsers: number;
    savedCost: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const handleAuthenticatedAction = (path: string) => {
    if (isAuthenticated) {
      setLocation(path);
    } else {
      setLocation("/login");
    }
  };

  const handleSearch = () => {
    handleAuthenticatedAction("/search");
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
                  남은 자재를 버리지 마시고<br />
                  <span className="text-green-100">이제 이웃과 함께</span> 나누세요
                </h1>
                <p className="text-xl mb-8 text-green-100">
                  버려지는 자재를 필요한 곳에, 더 나은 건설 환경을 만드는 나눔 플랫폼
                </p>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button
                    onClick={() => handleAuthenticatedAction("/upload")}
                    className="group bg-white text-green-600 hover:bg-green-50 px-8 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-2 border-white/20"
                  >
                    <Plus className="w-6 h-6 mr-3 group-hover:rotate-90 transition-transform duration-200" />
                    자재 등록하기
                    <ArrowRight className="w-5 h-5 ml-3 group-hover:translate-x-1 transition-transform duration-200" />
                  </Button>
                  
                  <Button
                    onClick={() => handleAuthenticatedAction("/search")}
                    variant="outline"
                    className="group bg-transparent text-white border-2 border-white/30 hover:bg-white/10 px-8 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                  >
                    <Search className="w-6 h-6 mr-3 group-hover:scale-110 transition-transform duration-200" />
                    자재 찾기
                    <ArrowRight className="w-5 h-5 ml-3 group-hover:translate-x-1 transition-transform duration-200" />
                  </Button>
                </div>
              </div>
              
              {/* Decorative Element - Floating 3D Icons */}
              <div className="relative lg:block hidden">
                <div className="relative w-full h-96 overflow-hidden">
                  {/* 3D H-Beam Icon - Floating Animation */}
                  <div className="absolute animate-float-1 w-16 h-16 top-12 right-16 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      <div className="absolute inset-0 bg-gradient-to-br from-amber-300 to-amber-500 rounded-lg shadow-xl transform rotate-12"></div>
                      <div className="absolute top-1 left-1 w-full h-full bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg shadow-xl transform rotate-6"></div>
                      <div className="absolute top-2 left-2 w-full h-full bg-gradient-to-br from-amber-500 to-amber-700 rounded-lg shadow-2xl"></div>
                      {/* H-beam detail */}
                      <div className="absolute top-6 left-6 w-4 h-4 bg-amber-200 rounded-sm shadow-sm"></div>
                    </div>
                  </div>
                  
                  {/* 3D Brick Stack Icon - Floating Animation */}
                  <div className="absolute animate-float-2 w-16 h-16 top-32 right-32 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      {/* Brick layers */}
                      <div className="absolute bottom-0 left-1 w-14 h-4 bg-gradient-to-r from-blue-400 to-blue-600 rounded-sm shadow-xl"></div>
                      <div className="absolute bottom-3 left-2 w-14 h-4 bg-gradient-to-r from-blue-500 to-blue-700 rounded-sm shadow-xl"></div>
                      <div className="absolute bottom-6 left-1 w-14 h-4 bg-gradient-to-r from-blue-300 to-blue-500 rounded-sm shadow-xl"></div>
                      <div className="absolute bottom-9 left-2 w-14 h-4 bg-gradient-to-r from-blue-400 to-blue-600 rounded-sm shadow-xl"></div>
                      {/* Mortar lines */}
                      <div className="absolute bottom-2 left-1 w-14 h-0.5 bg-blue-100 opacity-60"></div>
                      <div className="absolute bottom-5 left-1 w-14 h-0.5 bg-blue-100 opacity-60"></div>
                      <div className="absolute bottom-8 left-1 w-14 h-0.5 bg-blue-100 opacity-60"></div>
                    </div>
                  </div>
                  
                  {/* 3D Floor Tile Icon - Floating Animation */}
                  <div className="absolute animate-float-3 w-16 h-16 bottom-20 right-8 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      {/* Tile grid */}
                      <div className="absolute inset-0 bg-gradient-to-br from-green-300 to-green-500 rounded-lg shadow-xl transform rotate-6"></div>
                      <div className="absolute top-1 left-1 w-full h-full bg-gradient-to-br from-green-400 to-green-600 rounded-lg shadow-2xl"></div>
                      {/* Grid lines */}
                      <div className="absolute top-3 left-3 w-10 h-0.5 bg-green-200"></div>
                      <div className="absolute top-6 left-3 w-10 h-0.5 bg-green-200"></div>
                      <div className="absolute top-9 left-3 w-10 h-0.5 bg-green-200"></div>
                      <div className="absolute top-3 left-3 w-0.5 h-10 bg-green-200"></div>
                      <div className="absolute top-3 left-6 w-0.5 h-10 bg-green-200"></div>
                      <div className="absolute top-3 left-9 w-0.5 h-10 bg-green-200"></div>
                    </div>
                  </div>
                  
                  {/* 3D Tree/Landscape Icon - Floating Animation */}
                  <div className="absolute animate-float-4 w-16 h-16 top-48 right-48 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      {/* Tree trunk */}
                      <div className="absolute bottom-0 left-6 w-4 h-8 bg-gradient-to-b from-amber-600 to-amber-800 rounded-sm shadow-xl"></div>
                      {/* Tree crown layers */}
                      <div className="absolute bottom-6 left-4 w-8 h-6 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full shadow-xl"></div>
                      <div className="absolute bottom-7 left-3 w-10 h-7 bg-gradient-to-br from-purple-300 to-purple-500 rounded-full shadow-xl"></div>
                      <div className="absolute bottom-8 left-4 w-8 h-6 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full shadow-xl"></div>
                    </div>
                  </div>
                  
                  {/* Additional floating icons for more visual interest */}
                  <div className="absolute animate-float-5 w-12 h-12 top-8 right-64 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      {/* 3D Gear/Tool Icon */}
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-300 to-slate-500 rounded-full shadow-xl"></div>
                      <div className="absolute top-1 left-1 w-full h-full bg-gradient-to-br from-slate-400 to-slate-600 rounded-full shadow-2xl"></div>
                      <div className="absolute top-4 left-4 w-4 h-4 bg-slate-200 rounded-full shadow-sm"></div>
                    </div>
                  </div>
                  
                  <div className="absolute animate-float-6 w-12 h-12 bottom-32 right-56 transform hover:scale-125 transition-transform duration-300">
                    <div className="relative w-full h-full">
                      {/* 3D Cube Icon */}
                      <div className="absolute inset-1 bg-gradient-to-br from-orange-300 to-orange-500 rounded shadow-xl transform rotate-45"></div>
                      <div className="absolute top-2 left-2 w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-600 rounded shadow-2xl transform rotate-45"></div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>









        {/* Features Section */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-800 mb-4">
                나눔터 핵심기능 3가지
              </h2>
              <p className="text-xl text-slate-600">
                간단한 과정으로 환경을 지키고 포인트도 받으세요
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586l-.293-.293A1 1 0 0013.414 4H6.586a1 1 0 00-.707.293L5.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">
                  1. 남은 자재 바로 촬영/등록
                </h3>
                <p className="text-slate-600 mb-4">
                  현장에서 사진을 촬영하거나 업로드하고 자재 정보를 입력하세요
                </p>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600">
                    포함 정보
                  </div>
                  <div className="text-sm font-medium">
                    규격 • 수량 • 종류 • 상태
                  </div>
                </div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">2. 내주변 남은자재 나눔요청</h3>
                <p className="text-slate-600 mb-4">지도에서 내 주변의 자재를 찾아 나눔을 요청하세요</p>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600">요청 과정</div>
                  <div className="text-sm font-medium">신청 • 승인 • 운반 예약</div>
                </div>
              </div>
              
              <div className="text-center">
                <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-4">3. 나눔이 이뤄지면 탄소절감 포인트 획득</h3>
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
      {user && (
        <Button
          size="icon"
          className="fixed bottom-6 right-6 md:hidden w-14 h-14 bg-primary text-white rounded-full shadow-lg hover:bg-green-600"
          onClick={() => handleAuthenticatedAction("/upload")}
        >
          <Plus className="w-6 h-6" />
        </Button>
      )}

      <Footer />
    </div>
  );
}
