import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, MapPin, Truck, Award, TrendingUp, Leaf } from "lucide-react";
import type { User, Material, TransportRequest } from "@shared/schema";

export default function Dashboard() {
  const { data: user } = useQuery<User>({
    queryKey: ["/api/user/me"],
  });

  const { data: userMaterials = [] } = useQuery<Material[]>({
    queryKey: ["/api/user/materials"],
  });

  const { data: transportRequests = [] } = useQuery<TransportRequest[]>({
    queryKey: ["/api/user/transports"],
  });

  const { data: monthlyStats } = useQuery({
    queryKey: ["/api/user/stats/monthly"],
  });

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-500",
      assigned: "bg-blue-500",
      in_transit: "bg-purple-500",
      completed: "bg-green-500",
      cancelled: "bg-red-500",
    };
    return colors[status] || "bg-slate-500";
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      pending: "신청됨",
      assigned: "배차완료",
      in_transit: "운반중",
      completed: "완료",
      cancelled: "취소됨",
    };
    return texts[status] || status;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const activeTransport = transportRequests.find(req => req.status === "in_transit");

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-3xl font-bold text-slate-800 mb-4">나의 환경 영향 대시보드</h1>
            <p className="text-xl text-slate-600">나눔 활동이 환경에 미친 긍정적 영향을 확인하세요</p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Carbon Impact Chart */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold">월별 탄소절감량</h3>
                    <Select defaultValue="6months">
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="6months">최근 6개월</SelectItem>
                        <SelectItem value="1year">최근 1년</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Chart placeholder */}
                  <div className="h-64 bg-slate-50 rounded-lg flex items-center justify-center">
                    <div className="text-center text-slate-500">
                      <TrendingUp className="w-16 h-16 mx-auto mb-4" />
                      <p className="text-lg font-medium">차트 컴포넌트 영역</p>
                      <p className="text-sm">월별 탄소절감 추이</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Recent Activity */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-6">최근 나눔 활동</h3>
                  
                  <Tabs defaultValue="shared" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="shared">나눔한 자료</TabsTrigger>
                      <TabsTrigger value="received">받은 자료</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="shared" className="space-y-4 mt-6">
                      {userMaterials.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                          <Leaf className="w-12 h-12 mx-auto mb-4" />
                          <p>아직 나눔한 자재가 없습니다</p>
                        </div>
                      ) : (
                        userMaterials.slice(0, 5).map((material) => (
                          <div key={material.id} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                            <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                              </svg>
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-slate-800">{material.title}</div>
                              <div className="text-sm text-slate-600">
                                {material.createdAt && formatDate(material.createdAt.toString())} • {material.category}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-primary font-bold">+{material.points}P</div>
                              <div className="text-sm text-slate-600">
                                {material.carbonSavings}kg CO² 절감
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>
                    
                    <TabsContent value="received" className="space-y-4 mt-6">
                      {transportRequests.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                          <Truck className="w-12 h-12 mx-auto mb-4" />
                          <p>아직 받은 자재가 없습니다</p>
                        </div>
                      ) : (
                        transportRequests.slice(0, 5).map((transport) => (
                          <div key={transport.id} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                              <Truck className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-slate-800">자재 운반</div>
                              <div className="text-sm text-slate-600">
                                {transport.createdAt && formatDate(transport.createdAt.toString())} • 
                                {transport.pickup.address} → {transport.delivery.address}
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge className={`${getStatusColor(transport.status)} text-white`}>
                                {getStatusText(transport.status)}
                              </Badge>
                              {transport.estimatedDelivery && transport.status === "in_transit" && (
                                <div className="text-sm text-slate-600 mt-1">
                                  도착 예정: {new Date(transport.estimatedDelivery).toLocaleTimeString("ko-KR", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>
                  </Tabs>
                  
                  <Button variant="link" className="w-full mt-4 text-primary">
                    전체 활동 내역 보기 →
                  </Button>
                </CardContent>
              </Card>
            </div>
            
            {/* Sidebar */}
            <div className="space-y-6">
              
              {/* Personal Stats */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-6">나의 통계</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">나눔한 자재</span>
                      <span className="font-bold">{userMaterials.length}건</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">받은 자재</span>
                      <span className="font-bold">{transportRequests.filter(t => t.status === "completed").length}건</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">총 탄소절감</span>
                      <span className="font-bold text-primary">
                        {user?.totalCarbonSaved ? `${parseFloat(user.totalCarbonSaved.toString()).toFixed(1)}톤` : "0톤"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">보유 포인트</span>
                      <span className="font-bold text-secondary">{user?.carbonPoints || 0}P</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">나눔터 등급</span>
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                        {user?.level || "bronze"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Achievements */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-6">달성 배지</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Award className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-xs text-slate-600">첫 나눔</div>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Leaf className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-xs text-slate-600">환경지킴이</div>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="text-xs text-slate-600">나눔 마스터</div>
                    </div>
                    <div className="text-center opacity-50">
                      <div className="w-12 h-12 bg-slate-300 rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      </div>
                      <div className="text-xs text-slate-400">탄소 히어로</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Transport Tracking */}
              {activeTransport && (
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-6">현재 운반 현황</h3>
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-blue-800">자재 운반</span>
                        <Badge className="bg-blue-600 text-white">진행 중</Badge>
                      </div>
                      <div className="text-sm text-blue-600 mb-3 flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        {activeTransport.pickup.address} → {activeTransport.delivery.address}
                      </div>
                      <Progress value={65} className="mb-2" />
                      <div className="flex justify-between text-xs text-blue-600">
                        <span>출발 완료</span>
                        <span>65%</span>
                        <span>
                          도착 예정 {activeTransport.estimatedDelivery && 
                            new Date(activeTransport.estimatedDelivery).toLocaleTimeString("ko-KR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          }
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-center mt-4">
                      <Button variant="link" className="text-primary text-sm">
                        운반 기사 연락하기
                      </Button>
                    </div>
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
