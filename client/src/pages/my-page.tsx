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
  Edit,
  Save,
  Camera,
  HandHeart,
  CheckCircle,
  XCircle,
  BarChart3,
  Recycle,
  Target,
  Users,
  Activity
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

export default function MyPage() {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    nickname: "",
    phone: "",
    address: "",
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: user, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ["/api/user/me"],
  });

  const { data: userMaterials = [] } = useQuery<Material[]>({
    queryKey: ["/api/user/materials"],
  });

  const { data: userTransports = [] } = useQuery<any[]>({
    queryKey: ["/api/user/transports"],
  });

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats/monthly"],
  });

  // 전체 플랫폼 통계
  const { data: platformStats } = useQuery({
    queryKey: ["/api/stats"],
  });

  // 받은 나눔 요청 (자재 제공자용)
  const { data: receivedRequests = [] } = useQuery<any[]>({
    queryKey: ["/api/requests/received"],
  });

  // 보낸 나눔 요청 (자재 요청자용)
  const { data: sentRequests = [] } = useQuery<any[]>({
    queryKey: ["/api/requests/sent"],
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => apiRequest("PUT", "/api/user/profile", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      setIsEditing(false);
      toast({
        title: "프로필 업데이트 완료",
        description: "프로필 정보가 성공적으로 업데이트되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "업데이트 실패",
        description: "프로필 업데이트 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const updateRequestStatusMutation = useMutation({
    mutationFn: ({ requestId, status, notes }: { requestId: string; status: string; notes?: string }) =>
      apiRequest("PUT", `/api/requests/${requestId}/status`, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/requests/received"] });
      toast({
        title: "요청 처리 완료",
        description: "나눔 요청이 성공적으로 처리되었습니다.",
      });
    },
  });

  const handleEditToggle = () => {
    if (!isEditing && user) {
      setEditForm({
        name: user.name || "",
        nickname: user.nickname || "",
        phone: user.phone || "",
        address: user.address || "",
      });
    }
    setIsEditing(!isEditing);
  };

  const handleSave = () => {
    updateProfileMutation.mutate(editForm);
  };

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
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

            <Tabs defaultValue="dashboard" className="w-full">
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
                {/* User Header Card */}
                <Card>
                  <CardContent className="p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center space-x-6">
                        <div className="relative">
                          <Avatar className="w-24 h-24">
                            <AvatarFallback className="text-2xl">
                              {user.name?.charAt(0) || user.nickname?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-3xl font-bold text-slate-800">
                              {user.nickname || user.name}
                            </h1>
                            <Badge className={getLevelColor(user.level)}>
                              {getLevelName(user.level)}
                            </Badge>
                          </div>
                          <p className="text-slate-600 mb-4">{user.email}</p>
                          <div className="grid grid-cols-4 gap-8">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600">
                                {user.carbonPoints?.toLocaleString() || 0}
                              </div>
                              <div className="text-sm text-slate-600">포인트</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                {parseFloat((user.totalCarbonSaved || 0).toString()).toLocaleString()}
                              </div>
                              <div className="text-sm text-slate-600">탄소절감(kg)</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-purple-600">
                                {userMaterials.length}
                              </div>
                              <div className="text-sm text-slate-600">등록 자재</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-orange-600">
                                {sentRequests.length + receivedRequests.length}
                              </div>
                              <div className="text-sm text-slate-600">나눔 요청</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Carbon Progress Bar */}
                <CarbonProgressBar 
                  currentPoints={user.carbonPoints || 0}
                  currentLevel={user.level || "bronze"}
                  className="mb-8"
                  showDetails={true}
                  animate={true}
                />

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card>
                    <CardContent className="p-6 text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-green-100 rounded-lg">
                        <Leaf className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-800 mb-2">
                        {parseFloat((user.totalCarbonSaved || 0).toString()).toLocaleString()}
                      </div>
                      <div className="text-sm text-slate-600">총 탄소 절감량 (kg)</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-6 text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-blue-100 rounded-lg">
                        <Package className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-800 mb-2">
                        {userMaterials.length}
                      </div>
                      <div className="text-sm text-slate-600">등록한 자재</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-6 text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-purple-100 rounded-lg">
                        <HandHeart className="w-6 h-6 text-purple-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-800 mb-2">
                        {receivedRequests.length}
                      </div>
                      <div className="text-sm text-slate-600">받은 나눔 요청</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-6 text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-orange-100 rounded-lg">
                        <TrendingUp className="w-6 h-6 text-orange-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-800 mb-2">
                        {sentRequests.length}
                      </div>
                      <div className="text-sm text-slate-600">요청한 자재</div>
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Activities */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Recent Materials */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="w-5 h-5" />
                        최근 등록 자재
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {userMaterials.length > 0 ? (
                        <div className="space-y-4">
                          {userMaterials.slice(0, 3).map((material) => (
                            <div key={material.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                              <div>
                                <h4 className="font-medium">{material.name}</h4>
                                <p className="text-sm text-slate-600">{material.category}</p>
                              </div>
                              <Badge variant="outline">{material.quantity}개</Badge>
                            </div>
                          ))}
                          {userMaterials.length > 3 && (
                            <Button variant="outline" className="w-full">
                              더 보기 ({userMaterials.length - 3}개)
                            </Button>
                          )}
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

                  {/* Recent Requests */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <HandHeart className="w-5 h-5" />
                        최근 나눔 요청
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {(receivedRequests.length > 0 || sentRequests.length > 0) ? (
                        <div className="space-y-4">
                          {[...receivedRequests, ...sentRequests].slice(0, 3).map((request) => (
                            <div key={request.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                              <div>
                                <h4 className="font-medium">
                                  {request.materialName || "자재 요청"}
                                </h4>
                                <p className="text-sm text-slate-600">
                                  {formatDate(request.createdAt)}
                                </p>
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
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-slate-500">
                          <HandHeart className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                          <p>나눔 요청 내역이 없습니다</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Profile Tab */}
              <TabsContent value="profile">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5" />
                        개인정보
                      </CardTitle>
                      <Button onClick={handleEditToggle} variant="outline">
                        {isEditing ? <Save className="w-4 h-4 mr-2" /> : <Edit className="w-4 h-4 mr-2" />}
                        {isEditing ? "저장" : "편집"}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="name">이름</Label>
                        {isEditing ? (
                          <Input
                            id="name"
                            value={editForm.name}
                            onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                          />
                        ) : (
                          <div className="p-2 text-slate-800">{user.name}</div>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="nickname">닉네임</Label>
                        {isEditing ? (
                          <Input
                            id="nickname"
                            value={editForm.nickname}
                            onChange={(e) => setEditForm({...editForm, nickname: e.target.value})}
                          />
                        ) : (
                          <div className="p-2 text-slate-800">{user.nickname}</div>
                        )}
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
                        {isEditing ? (
                          <Input
                            id="phone"
                            value={editForm.phone}
                            onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                          />
                        ) : (
                          <div className="p-2 text-slate-800 flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            {user.phone}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="address">주소</Label>
                      {isEditing ? (
                        <Input
                          id="address"
                          value={editForm.address}
                          onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                        />
                      ) : (
                        <div className="p-2 text-slate-800 flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {user.address}
                        </div>
                      )}
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        가입일: {formatDate(user.createdAt || "")}
                      </div>
                    </div>
                    {isEditing && (
                      <div className="flex gap-2">
                        <Button onClick={handleSave} disabled={updateProfileMutation.isPending}>
                          {updateProfileMutation.isPending ? "저장 중..." : "저장"}
                        </Button>
                        <Button variant="outline" onClick={() => setIsEditing(false)}>
                          취소
                        </Button>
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
                        <div className="space-y-4">
                          {receivedRequests.map((request) => (
                            <div key={request.id} className="border rounded-lg p-4">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                  <h3 className="font-medium text-lg mb-1">요청자: {request.requesterName || "익명"}</h3>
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
                              
                              {request.status === 'pending' && (
                                <div className="flex gap-2 pt-3 border-t">
                                  <Button 
                                    size="sm" 
                                    onClick={() => handleRequestAction(request.id, 'approved')}
                                    disabled={updateRequestStatusMutation.isPending}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    승인
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => handleRequestAction(request.id, 'rejected')}
                                    disabled={updateRequestStatusMutation.isPending}
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    거절
                                  </Button>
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
                      운반 내역 ({userTransports.length}건)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {userTransports.length > 0 ? (
                      <div className="space-y-4">
                        {userTransports.map((transport) => (
                          <div key={transport.id} className="border rounded-lg p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h3 className="font-medium text-lg mb-1">{transport.materialName}</h3>
                                <div className="text-sm text-slate-600 space-y-1">
                                  <div>운반 거리: {transport.distance}km</div>
                                  <div>운반비: {formatCurrency(transport.cost)}</div>
                                  <div>운반일: {formatDate(transport.createdAt)}</div>
                                </div>
                              </div>
                              <Badge variant="outline">{transport.status}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <Clock className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <p>운반 내역이 없습니다</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Analytics Tab */}
              <TabsContent value="analytics">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 플랫폼 전체 통계 */}
                  {platformStats && (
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
                            <span className="font-semibold">{platformStats.totalMaterials}개</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">총 탄소 절감량</span>
                            <span className="font-semibold">{parseFloat(platformStats.carbonReduced).toLocaleString()}kg</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">총 절약 비용</span>
                            <span className="font-semibold">{formatCurrency(parseFloat(platformStats.totalSavings))}</span>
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