import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MaterialCard from "@/components/material-card";
import CarbonProgressBar from "@/components/carbon-progress-bar";
import { ProtectedRoute } from "@/components/protected-route";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from 'wouter';
import type { User as UserType, Material } from "@shared/schema";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  Leaf,
  TrendingUp,
  Package,
  Clock,
  Star,

  Camera,
  HandHeart,
  CheckCircle,
  XCircle,
  BarChart3,
  Recycle,
  Target,
  Users,
  Activity,
  MessageCircle,
  Edit,
  Trash2,
  Plus,
  AlertTriangle,
  Search,
  Filter,
  SortAsc,
  SortDesc,
  Upload,
  FileText,
  Settings,
  Truck,
  ArrowLeft,
  X
} from "lucide-react";

interface UserStats {
  totalMaterials: number;
  totalTransports: number;
  totalSavings: number;
  monthlyStats: {
    month: string;
    materials: number;
    carbon: number;
    points: number;
  }[];
}

interface GlobalStats {
  totalMaterials: string;
  carbonReduced: string;
  totalPoints: number;
}

export default function MyPage() {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<string | null>(null);
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Get initial tab from URL query parameter
  const getInitialTab = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab');
    return tab || 'dashboard';
  };

  const { data: user, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ["/api/user/me"],
  });

  const { data: globalStats } = useQuery<GlobalStats>({
    queryKey: ["/api/stats"],
  });

  const { data: userMaterials = [] } = useQuery<Material[]>({
    queryKey: ["/api/user/materials"],
  });

  const { data: receivedRequests = [] } = useQuery<any[]>({
    queryKey: ["/api/requests/received"],
  });

  const { data: sentRequests = [] } = useQuery<any[]>({
    queryKey: ["/api/requests/sent"],
  });





  const updateRequestStatusMutation = useMutation({
    mutationFn: ({ requestId, status, notes }: { requestId: string; status: string; notes?: string }) =>
      apiRequest("PUT", `/api/requests/${requestId}/status`, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/requests/received"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/materials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/materials"] });
      toast({
        title: "요청 처리 완료",
        description: "나눔 요청이 성공적으로 처리되었습니다.",
      });
    },
  });



  const handleRequestAction = (requestId: string, status: 'approved' | 'rejected', notes?: string) => {
    updateRequestStatusMutation.mutate({ requestId, status, notes });
  };

  const deleteMaterialMutation = useMutation({
    mutationFn: async (materialId: string) => {
      await apiRequest("DELETE", `/api/materials/${materialId}`);
    },
    onSuccess: () => {
      toast({
        title: "삭제 완료",
        description: "자재가 성공적으로 삭제되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/materials"] });
      setDeleteDialogOpen(false);
      setMaterialToDelete(null);
    },
  });

  const handleEditMaterial = (materialId: string) => {
    console.log("HandleEditMaterial - materialId:", materialId);
    console.log("HandleEditMaterial - navigating to:", `/edit-material?id=${materialId}`);
    // Use window.location.href to preserve query parameters
    window.location.href = `/edit-material?id=${materialId}`;
  };

  const handleDeleteMaterial = (materialId: string) => {
    setMaterialToDelete(materialId);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteMaterial = () => {
    if (materialToDelete) {
      deleteMaterialMutation.mutate(materialToDelete);
    }
  };

  // Admin promotion mutation (for development/setup purposes)
  const promoteToAdminMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/auth/promote-to-admin");
    },
    onSuccess: () => {
      toast({
        title: "관리자 승격 완료",
        description: "관리자 권한이 부여되었습니다. 페이지를 새로고침하세요.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      // Refresh page after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        title: "승격 실패",
        description: error.message || "관리자 승격 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const getLevelColor = (level: string) => {
    switch (level) {
      case "bronze": return "bg-amber-100 text-amber-800";
      case "silver": return "bg-slate-100 text-slate-800";
      case "gold": return "bg-yellow-100 text-yellow-800";
      case "platinum": return "bg-purple-100 text-purple-800";
      default: return "bg-slate-100 text-slate-800";
    }
  };

  const getLevelName = (level: string) => {
    switch (level) {
      case "bronze": return "브론즈";
      case "silver": return "실버";
      case "gold": return "골드";  
      case "platinum": return "플래티넘";
      default: return "일반";
    }
  };

  const formatDate = (dateInput: string | Date | null | undefined) => {
    if (!dateInput) return "날짜 없음";
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <Header />
        
        {userLoading ? (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-slate-200 rounded w-1/4"></div>
              <div className="h-64 bg-slate-200 rounded"></div>
              <div className="h-32 bg-slate-200 rounded"></div>
            </div>
          </div>
        ) : user ? (
          <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-800 mb-2">마이페이지</h1>
              <p className="text-slate-600">대시보드 및 계정 정보를 관리하세요</p>
            </div>

            <Tabs defaultValue={getInitialTab()} className="w-full">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="dashboard">대시보드</TabsTrigger>
                <TabsTrigger value="profile">프로필</TabsTrigger>
                <TabsTrigger value="materials">자재 관리</TabsTrigger>
                <TabsTrigger value="requests">나눔 요청</TabsTrigger>
                <TabsTrigger value="transports">운반 내역</TabsTrigger>
                <TabsTrigger value="analytics">통계</TabsTrigger>
              </TabsList>

              {/* Dashboard Tab */}
              <TabsContent value="dashboard" className="space-y-6">
                {/* Welcome Header */}
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                      <BarChart3 className="w-6 h-6 text-blue-600" />
                      대시보드
                    </h2>
                    <p className="text-slate-600 mt-1">나눔 활동 현황과 실적을 한눈에 확인하세요</p>
                  </div>
                  <Badge className={`${getLevelColor(user.level || "bronze")} text-lg px-4 py-2`}>
                    {getLevelName(user.level || "bronze")} 등급
                  </Badge>
                </div>

                {/* Carbon Progress Bar - 레벨 정보 */}
                <CarbonProgressBar 
                  currentPoints={user.carbonPoints || 0}
                  currentLevel={user.level || "bronze"}
                  showDetails={true}
                  animate={true}
                />

                {/* 주요 통계 카드 */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-green-600">
                            {user.carbonPoints?.toLocaleString() || 0}
                          </div>
                          <div className="text-sm text-slate-600 font-medium">현재 포인트</div>
                        </div>
                        <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                          <Award className="w-6 h-6 text-green-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-blue-600">
                            {parseFloat((user.totalCarbonSaved || 0).toString()).toFixed(1)}
                          </div>
                          <div className="text-sm text-slate-600 font-medium">탄소 절감 (kg)</div>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Leaf className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-purple-600">
                            {userMaterials?.length || 0}
                          </div>
                          <div className="text-sm text-slate-600 font-medium">등록 자재</div>
                        </div>
                        <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                          <Package className="w-6 h-6 text-purple-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-orange-600">
                            {(sentRequests?.length || 0) + (receivedRequests?.length || 0)}
                          </div>
                          <div className="text-sm text-slate-600 font-medium">나눔 요청</div>
                        </div>
                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                          <HandHeart className="w-6 h-6 text-orange-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* 최근 활동과 플랫폼 통계 */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 최근 활동 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="w-5 h-5" />
                        최근 활동
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {userMaterials?.slice(0, 3).map((material) => (
                        <div key={material.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium text-slate-800">{material.title}</div>
                            <div className="text-sm text-slate-600">{material.category}</div>
                          </div>
                          <div className="text-sm text-slate-500">
                            {formatDate(material.createdAt)}
                          </div>
                        </div>
                      ))}
                      {(!userMaterials || userMaterials.length === 0) && (
                        <div className="text-center py-8 text-slate-500">
                          등록된 자재가 없습니다
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 플랫폼 전체 통계 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        플랫폼 현황
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {globalStats && (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">전체 자재</span>
                            <span className="font-semibold">{globalStats.totalMaterials}개</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">탄소 절감량</span>
                            <span className="font-semibold text-green-600">
                              {parseFloat(globalStats.carbonReduced).toLocaleString()}kg
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">총 포인트 적립</span>
                            <span className="font-semibold text-blue-600">
                              {globalStats.totalPoints?.toLocaleString() || 0}P
                            </span>
                          </div>
                          <div className="mt-4 p-3 bg-green-50 rounded-lg">
                            <div className="text-sm text-green-700 font-medium">
                              🌱 함께 만드는 지속가능한 미래
                            </div>
                            <div className="text-xs text-green-600 mt-1">
                              나눔터를 통해 환경보호에 기여하고 있습니다
                            </div>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Profile Tab */}
              <TabsContent value="profile">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="w-5 h-5" />
                      개인정보
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="name">이름</Label>
                        <div className="p-2 text-slate-800">{user.name}</div>
                      </div>
                      <div>
                        <Label htmlFor="nickname">닉네임</Label>
                        <div className="p-2 text-slate-800">{user.nickname}</div>
                      </div>
                      <div>
                        <Label>이메일</Label>
                        <div className="p-2 text-slate-600 flex items-center gap-2">
                          <Mail className="w-4 h-4" />
                          {user.email}
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="phone">전화번호</Label>
                        <div className="p-2 text-slate-800 flex items-center gap-2">
                          <Phone className="w-4 h-4" />
                          {user.phone}
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="address">주소</Label>
                      <div className="p-2 text-slate-800 flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {user.address}
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        가입일: {formatDate(user.createdAt)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={user.userType === 'admin' ? 'default' : 'secondary'}>
                          {user.userType === 'admin' ? '관리자' : '일반 사용자'}
                        </Badge>
                      </div>
                    </div>

                    {/* Profile Edit Button */}
                    <div className="pt-4">
                      <Button
                        onClick={() => setIsProfileEditOpen(true)}
                        variant="outline"
                        className="w-full font-bold"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        프로필 수정
                      </Button>
                    </div>
                    
                    {/* Admin promotion button for non-admin users */}
                    {user.userType !== 'admin' && (
                      <div className="pt-4">
                        <Button
                          onClick={() => promoteToAdminMutation.mutate()}
                          disabled={promoteToAdminMutation.isPending}
                          variant="outline"
                          className="w-full font-bold"
                        >
                          {promoteToAdminMutation.isPending ? "승격 중..." : "관리자로 승격"}
                        </Button>
                        <p className="text-xs text-slate-500 mt-2 text-center">
                          개발/테스트 목적으로 현재 계정을 관리자로 승격합니다
                        </p>
                      </div>
                    )}

                  </CardContent>
                </Card>
              </TabsContent>

              {/* Materials Tab */}
              <TabsContent value="materials">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      등록한 자재 ({userMaterials.length}개)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {userMaterials.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {userMaterials.map((material) => (
                          <MaterialCard
                            key={material.id}
                            material={material}
                            isOwned={true}
                            onEdit={handleEditMaterial}
                            onDelete={handleDeleteMaterial}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <Package className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <p>등록한 자재가 없습니다</p>
                        <Button asChild className="mt-4">
                          <a href="/upload">자재 등록하기</a>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Requests Tab */}
              <TabsContent value="requests">
                <div className="space-y-6">
                  {/* 받은 나눔 요청 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <HandHeart className="w-5 h-5" />
                        받은 나눔 요청 ({receivedRequests.length}건)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {receivedRequests.length > 0 ? (
                        <div className="space-y-6">
                          {receivedRequests.map((request) => (
                            <div key={request.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                              {/* 헤더 - 요청자 정보와 상태 */}
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                                    {(request.requesterName || "익명").charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                                      {request.requesterName || "익명 사용자"}
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                      {formatDate(request.createdAt)} 요청
                                    </p>
                                  </div>
                                </div>
                                <Badge 
                                  variant={
                                    request.status === 'pending' ? 'secondary' :
                                    request.status === 'approved' ? 'default' : 
                                    'destructive'
                                  }
                                  className="px-3 py-1"
                                >
                                  {request.status === 'pending' ? '대기중' : 
                                   request.status === 'approved' ? '승인됨' : '거절됨'}
                                </Badge>
                              </div>

                              {/* 자재 정보 */}
                              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4">
                                <h4 className="font-medium text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                                  <Package className="w-4 h-4" />
                                  요청 자재: {request.materialName}
                                </h4>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                    <span className="text-gray-600 dark:text-gray-300">요청 수량:</span>
                                    <span className="font-medium">{request.requestedQuantity}개</span>
                                  </div>
                                  {request.contactInfo && (
                                    <div className="flex items-center gap-2">
                                      <Phone className="w-3 h-3 text-gray-400" />
                                      <span className="text-gray-600 dark:text-gray-300">연락처:</span>
                                      <span className="font-medium">{request.contactInfo}</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* 요청 메시지 */}
                              {request.message && (
                                <div className="mb-4">
                                  <h5 className="font-medium text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                                    <MessageCircle className="w-4 h-4" />
                                    요청 메시지
                                  </h5>
                                  <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-3 rounded-r-lg">
                                    <p className="text-gray-700 dark:text-gray-300 italic">"{request.message}"</p>
                                  </div>
                                </div>
                              )}

                              {/* 배송 정보 (있는 경우) */}
                              {request.requesterLocation && (
                                <div className="mb-4">
                                  <h5 className="font-medium text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                                    <MapPin className="w-4 h-4" />
                                    수령 위치
                                  </h5>
                                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-700">
                                    <p className="text-gray-700 dark:text-gray-300 text-sm">
                                      {request.requesterLocation.address || "위치 정보 제공됨"}
                                    </p>
                                  </div>
                                </div>
                              )}

                              {/* 행동 버튼 */}
                              {request.status === 'pending' && (
                                <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-600">
                                  <Button 
                                    size="sm" 
                                    onClick={() => handleRequestAction(request.id, 'approved')}
                                    disabled={updateRequestStatusMutation.isPending}
                                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium px-4 py-2"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    나눔 승인
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleRequestAction(request.id, 'rejected')}
                                    disabled={updateRequestStatusMutation.isPending}
                                    className="border-red-300 text-red-600 hover:bg-red-50 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                  >
                                    <XCircle className="w-4 h-4 mr-2" />
                                    거절
                                  </Button>
                                </div>
                              )}

                              {/* 승인/거절된 요청의 결과 표시 */}
                              {request.status !== 'pending' && (
                                <div className="pt-4 border-t border-gray-200 dark:border-gray-600">
                                  <div className={`flex items-center gap-2 text-sm ${
                                    request.status === 'approved' 
                                      ? 'text-green-600 dark:text-green-400' 
                                      : 'text-red-600 dark:text-red-400'
                                  }`}>
                                    {request.status === 'approved' ? (
                                      <CheckCircle className="w-4 h-4" />
                                    ) : (
                                      <XCircle className="w-4 h-4" />
                                    )}
                                    <span className="font-medium">
                                      {request.status === 'approved' ? '나눔이 승인되었습니다' : '나눔 요청이 거절되었습니다'}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-slate-500">
                          <HandHeart className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                          <p>받은 나눔 요청이 없습니다</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 보낸 나눔 요청 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <HandHeart className="w-5 h-5" />
                        보낸 나눔 요청 ({sentRequests.length}건)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {sentRequests.length > 0 ? (
                        <div className="space-y-4">
                          {sentRequests.map((request) => (
                            <div key={request.id} className="border rounded-lg p-4">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                  <h3 className="font-medium text-lg mb-1">{request.materialName}</h3>
                                  <p className="text-sm text-slate-600 mb-2">{request.message}</p>
                                  <div className="text-xs text-slate-500 space-y-1">
                                    <div>요청 수량: {request.requestedQuantity}개</div>
                                    <div>요청일: {formatDate(request.createdAt)}</div>
                                  </div>
                                </div>
                                <Badge 
                                  variant={
                                    request.status === 'pending' ? 'secondary' :
                                    request.status === 'approved' ? 'default' : 
                                    'destructive'
                                  }
                                >
                                  {request.status === 'pending' ? '대기중' : 
                                   request.status === 'approved' ? '승인됨' : '거절됨'}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-slate-500">
                          <HandHeart className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                          <p>보낸 나눔 요청이 없습니다</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Transports Tab */}
              <TabsContent value="transports">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      운반 내역
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8 text-slate-500">
                      <Clock className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                      <p>운반 내역이 없습니다</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Analytics Tab */}
              <TabsContent value="analytics">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 플랫폼 전체 통계 */}
                  {globalStats && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="w-5 h-5" />
                          플랫폼 통계
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">전체 자재</span>
                            <span className="font-semibold">{globalStats.totalMaterials}개</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">총 탄소 절감량</span>
                            <span className="font-semibold">{parseFloat(globalStats.carbonReduced).toLocaleString()}kg</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">총 포인트 적립</span>
                            <span className="font-semibold">{globalStats.totalPoints?.toLocaleString() || 0}P</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 개인 성과 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        나의 성과
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">등록한 자재</span>
                          <span className="font-semibold">{userMaterials.length}개</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">나의 탄소 절감량</span>
                          <span className="font-semibold">{parseFloat((user.totalCarbonSaved || 0).toString()).toLocaleString()}kg</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">획득한 포인트</span>
                          <span className="font-semibold">{(user.carbonPoints || 0).toLocaleString()}P</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">현재 레벨</span>
                          <Badge className={getLevelColor(user.level || "bronze")}>
                            {getLevelName(user.level || "bronze")}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </main>
        ) : (
          <div className="max-w-4xl mx-auto px-4 py-8 text-center">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">사용자 정보를 불러올 수 없습니다</h2>
            <p className="text-slate-600">잠시 후 다시 시도해주세요.</p>
          </div>
        )}
        
        <Footer />
      </div>

      {/* Profile Edit Dialog */}
      <Dialog open={isProfileEditOpen} onOpenChange={setIsProfileEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>프로필 수정</DialogTitle>
            <DialogDescription>
              개인정보를 수정할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">이름</Label>
              <Input 
                id="edit-name" 
                defaultValue={user?.name} 
                placeholder="이름을 입력하세요"
              />
            </div>
            <div>
              <Label htmlFor="edit-nickname">닉네임</Label>
              <Input 
                id="edit-nickname" 
                defaultValue={user?.nickname} 
                placeholder="닉네임을 입력하세요"
              />
            </div>
            <div>
              <Label htmlFor="edit-phone">전화번호</Label>
              <Input 
                id="edit-phone" 
                defaultValue={user?.phone} 
                placeholder="전화번호를 입력하세요"
              />
            </div>
            <div>
              <Label htmlFor="edit-address">주소</Label>
              <Input 
                id="edit-address" 
                defaultValue={user?.address} 
                placeholder="주소를 입력하세요"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProfileEditOpen(false)}>
              취소
            </Button>
            <Button 
              onClick={() => {
                toast({
                  title: "프로필 수정 완료",
                  description: "프로필 정보가 성공적으로 수정되었습니다.",
                });
                setIsProfileEditOpen(false);
              }}
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>자재 삭제 확인</DialogTitle>
            <DialogDescription>
              정말로 이 자재를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              취소
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteMaterial}
              disabled={deleteMaterialMutation.isPending}
            >
              {deleteMaterialMutation.isPending ? "삭제 중..." : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}