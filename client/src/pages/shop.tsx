import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import CarbonProgressBar from "@/components/carbon-progress-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Gift, Heart, GraduationCap } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ShopItem, User } from "@shared/schema";

export default function Shop() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user } = useQuery<User>({
    queryKey: ["/api/user/me"],
  });

  const { data: shopItems = [], isLoading, error } = useQuery<ShopItem[]>({
    queryKey: ["/api/shop/items", selectedCategory],
    queryFn: async () => {
      const params = selectedCategory === "all" ? "" : `?category=${selectedCategory}`;
      const response = await fetch(`/api/shop/items${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch shop items');
      }
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }
  });

  const redeemItemMutation = useMutation({
    mutationFn: (itemId: string) => apiRequest("POST", `/api/shop/redeem/${itemId}`, {}),
    onSuccess: () => {
      toast({
        title: "교환 완료",
        description: "포인트가 차감되고 상품이 지급되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shop/items"] });
    },
    onError: (error: any) => {
      toast({
        title: "교환 실패",
        description: error.message || "포인트가 부족하거나 상품이 품절되었습니다.",
        variant: "destructive",
      });
    },
  });

  const categories = [
    { id: "all", name: "전체", icon: null },
    { id: "voucher", name: "상품권", icon: Gift },
    { id: "eco_product", name: "친환경 제품", icon: Heart },
    { id: "donation", name: "기부", icon: Heart },
    { id: "education", name: "교육", icon: GraduationCap },
  ];

  const getCategoryIcon = (category: string) => {
    const categoryMap: Record<string, any> = {
      voucher: Gift,
      eco_product: Heart,
      donation: Heart,
      education: GraduationCap,
    };
    return categoryMap[category];
  };

  const getCategoryColor = (category: string) => {
    const colorMap: Record<string, string> = {
      voucher: "bg-blue-500",
      eco_product: "bg-green-500",
      donation: "bg-red-500",
      education: "bg-purple-500",
    };
    return colorMap[category] || "bg-primary";
  };

  // Ensure shopItems is always an array
  const safeShopItems = Array.isArray(shopItems) ? shopItems : [];
  const filteredItems = selectedCategory === "all" 
    ? safeShopItems 
    : safeShopItems.filter(item => item.category === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-3xl font-bold text-slate-800 mb-4">탄소절감 포인트샵</h1>
            <p className="text-xl text-slate-600">모은 포인트로 상품도 구매하고 기부도 하세요</p>
          </div>
          
          {/* Points Summary */}
          <div className="eco-gradient rounded-2xl p-6 mb-6 text-white">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold mb-2">{user?.carbonPoints || 0}</div>
                <div className="text-green-100">보유 포인트</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold mb-2">
                  {Math.round((user?.totalCarbonSaved ? parseFloat(user.totalCarbonSaved.toString()) : 0) * 100) / 100}톤
                </div>
                <div className="text-green-100">총 탄소절감량</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold mb-2">{user?.level || "bronze"}</div>
                <div className="text-green-100">나눔터 등급</div>
              </div>
            </div>
          </div>

          {/* Animated Carbon Progress Bar */}
          {user && (
            <CarbonProgressBar 
              currentPoints={user.carbonPoints || 0}
              currentLevel={user.level || "bronze"}
              className="mb-8"
              showDetails={true}
              animate={true}
            />
          )}
          
          {/* Category Tabs */}
          <Tabs defaultValue="all" onValueChange={setSelectedCategory} className="mb-8">
            <TabsList className="grid w-full grid-cols-5">
              {categories.map((category) => {
                const Icon = category.icon;
                return (
                  <TabsTrigger key={category.id} value={category.id} className="flex items-center space-x-2">
                    {Icon && <Icon className="w-4 h-4" />}
                    <span className="hidden sm:inline">{category.name}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
          
          {/* Shop Items Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <div className="h-40 bg-slate-200 rounded-t-lg"></div>
                  <CardContent className="p-4 space-y-3">
                    <div className="h-4 bg-slate-200 rounded"></div>
                    <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-8 bg-slate-200 rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-slate-400 mb-4">
                  <Gift className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-semibold text-slate-600 mb-2">
                  해당 카테고리에 상품이 없습니다
                </h3>
                <p className="text-slate-500">
                  다른 카테고리를 확인해보세요
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredItems.map((item) => {
                const Icon = getCategoryIcon(item.category);
                const canAfford = (user?.carbonPoints || 0) >= item.pointsCost;
                const isAvailable = item.available && (item.stock === null || item.stock > 0);
                
                return (
                  <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="relative">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-40 object-cover"
                        />
                      ) : (
                        <div className="w-full h-40 bg-slate-100 flex items-center justify-center">
                          {Icon && <Icon className="w-12 h-12 text-slate-400" />}
                        </div>
                      )}
                      
                      {item.category === "voucher" && (
                        <div className="absolute top-3 right-3">
                          <Badge className="bg-primary text-white">인기</Badge>
                        </div>
                      )}
                      
                      {item.category === "donation" && (
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-green-600 text-white">기부</Badge>
                        </div>
                      )}
                    </div>
                    
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-slate-800 mb-2">{item.name}</h3>
                      {item.description && (
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{item.description}</p>
                      )}
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center text-primary font-bold">
                          <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                          </svg>
                          <span>{item.pointsCost}P</span>
                        </div>
                        
                        <Button
                          size="sm"
                          className={`${getCategoryColor(item.category)} text-white hover:opacity-90`}
                          disabled={!canAfford || !isAvailable || redeemItemMutation.isPending}
                          onClick={() => redeemItemMutation.mutate(item.id)}
                        >
                          {!isAvailable ? "품절" :
                           !canAfford ? "포인트 부족" :
                           item.category === "donation" ? "기부하기" :
                           item.category === "education" ? "수강하기" :
                           "교환하기"}
                        </Button>
                      </div>
                      
                      {item.stock !== null && (
                        <div className="text-xs text-slate-500 mt-2">
                          재고: {item.stock}개
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
          
          {filteredItems.length > 0 && (
            <div className="text-center mt-8">
              <Button variant="outline">
                더 많은 상품 보기
              </Button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
