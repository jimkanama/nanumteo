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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 text-white py-12 lg:py-20">
          <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle at 25% 50%, rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '40px 40px'}} />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl lg:text-6xl font-extrabold mb-6 leading-tight tracking-tight">
                  남은 자재를 버리지 마시고<br />
                  <span className="text-emerald-200">이제 이웃과 함께</span> 나누세요
                </h1>
                <p className="text-lg lg:text-xl mb-10 text-emerald-100/90 max-w-lg">
                  버려지는 자재를 필요한 곳에, 더 나은 건설 환경을 만드는 나눔 플랫폼
                </p>
              </div>
              
              {/* Large Action Buttons - Right Side */}
              <div className="flex flex-col gap-8 justify-center items-center lg:items-end">
                {/* Upload Button */}
                <Button
                  onClick={() => handleAuthenticatedAction("/upload")}
                  className="group relative overflow-hidden bg-white text-emerald-700 hover:bg-emerald-50 px-8 py-6 text-xl font-bold rounded-2xl premium-shadow-xl hover:premium-shadow-xl transform hover:scale-[1.02] transition-all duration-300 w-full max-w-sm"
                >
                  <div className="relative flex items-center justify-center">
                    <div className="flex items-center justify-center w-14 h-14 bg-emerald-100 rounded-xl mr-4 group-hover:bg-emerald-200 transition-colors duration-300">
                      <Plus className="w-8 h-8 text-green-600 group-hover:rotate-90 transition-transform duration-300" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-2xl font-black">자재 등록</div>
                      <div className="text-sm text-green-500 font-medium">남은 자재를 공유하세요</div>
                    </div>
                    <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-1 transition-transform duration-300" />
                  </div>
                </Button>
                
                {/* Search Button */}
                <Button
                  onClick={() => handleAuthenticatedAction("/search")}
                  variant="outline"
                  className="group relative overflow-hidden bg-white/10 text-white border-2 border-white/30 hover:bg-white/20 px-8 py-6 text-xl font-bold rounded-2xl premium-shadow-xl transform hover:scale-[1.02] transition-all duration-300 w-full max-w-sm"
                >
                  <div className="relative flex items-center justify-center">
                    <div className="flex items-center justify-center w-16 h-16 bg-white/20 rounded-2xl mr-4 group-hover:bg-white/30 transition-colors duration-300">
                      <Search className="w-8 h-8 text-white group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-2xl font-black text-white">자재 찾기</div>
                      <div className="text-sm text-green-100 font-medium">필요한 자재를 검색하세요</div>
                    </div>
                    <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-1 transition-transform duration-300" />
                  </div>
                </Button>
              </div>

            </div>
          </div>
        </section>









        {/* Features Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 mb-4">
                나눔터 핵심기능 3가지
              </h2>
              <p className="text-lg text-slate-500 max-w-2xl mx-auto">
                간단한 과정으로 환경을 지키고 포인트도 받으세요
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center group p-8 rounded-2xl hover:bg-white hover:premium-shadow-lg transition-all duration-300">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586l-.293-.293A1 1 0 0013.414 4H6.586a1 1 0 00-.707.293L5.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-3">
                  1. 남은 자재 바로 촬영/등록
                </h3>
                <p className="text-slate-500 mb-4 text-sm leading-relaxed">
                  현장에서 사진을 촬영하거나 업로드하고 자재 정보를 입력하세요
                </p>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <div className="text-sm text-slate-600">
                    포함 정보
                  </div>
                  <div className="text-sm font-medium">
                    규격 • 수량 • 종류 • 상태
                  </div>
                </div>
              </div>
              
              <div className="text-center group p-8 rounded-2xl hover:bg-white hover:premium-shadow-lg transition-all duration-300">
                <div className="w-16 h-16 bg-gradient-to-br from-teal-400 to-teal-600 shadow-lg rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-3">2. 내주변 남은자재 나눔요청</h3>
                <p className="text-slate-500 mb-4 text-sm leading-relaxed">지도에서 내 주변의 자재를 찾아 나눔을 요청하세요</p>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <div className="text-sm text-slate-600">요청 과정</div>
                  <div className="text-sm font-medium">신청 • 승인 • 운반 예약</div>
                </div>
              </div>
              
              <div className="text-center group p-8 rounded-2xl hover:bg-white hover:premium-shadow-lg transition-all duration-300">
                <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-600 shadow-lg rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-3">3. 나눔이 이뤄지면 탄소절감 포인트 획득</h3>
                <p className="text-slate-500 mb-4 text-sm leading-relaxed">나눔 완료 시 탄소절감량에 따라 포인트를 적립하고 다양한 혜택을 누리세요</p>
                <div className="bg-slate-50 p-4 rounded-xl">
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
          className="fixed bottom-6 right-6 md:hidden w-14 h-14 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
          onClick={() => handleAuthenticatedAction("/upload")}
        >
          <Plus className="w-6 h-6" />
        </Button>
      )}

      <Footer />
    </div>
  );
}
