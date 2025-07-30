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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useToast } from "@/hooks/use-toast";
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
  Camera
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  nickname: string;
  phone: string;
  address: string;
  userType: "donor" | "beneficiary";
  carbonPoints: number;
  totalCarbonSaved: number;
  level: string;
  createdAt: string;
}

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
  const { toast } = useToast();

  const { data: user, isLoading: userLoading } = useQuery<UserProfile>({
    queryKey: ["/api/user/me"],
  });

  const { data: userMaterials = [] } = useQuery<any[]>({
    queryKey: ["/api/user/materials"],
  });

  const { data: userTransports = [] } = useQuery<any[]>({
    queryKey: ["/api/user/transports"],
  });

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/user/stats/monthly"],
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

  const handleEditToggle = () => {
    if (!isEditing && user) {
      setEditForm({
        name: user.name,
        nickname: user.nickname,
        phone: user.phone,
        address: user.address,
      });
    }
    setIsEditing(!isEditing);
  };

  const handleSave = () => {
    updateProfileMutation.mutate(editForm);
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



  if (userLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-1/4"></div>
            <div className="h-64 bg-slate-200 rounded"></div>
            <div className="h-32 bg-slate-200 rounded"></div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-slate-600">로그인이 필요합니다.</p>
              <Button asChild className="mt-4">
                <a href="/login">로그인</a>
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <Card className="mb-8">
          <CardContent className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-6">
                <div className="relative">
                  <Avatar className="w-24 h-24">
                    <AvatarFallback className="text-2xl">
                      {user.name?.charAt(0) || user.nickname?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute -bottom-2 -right-2 rounded-full p-2"
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold text-slate-800">
                      {user.nickname || user.name}
                    </h1>
                    <Badge className={getLevelColor(user.level)}>
                      {getLevelName(user.level)}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {user.userType === "donor" ? "기부자" : "수혜자"}
                    </Badge>
                  </div>
                  <p className="text-slate-600 mb-4">{user.email}</p>
                  <div className="grid grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {user.carbonPoints.toLocaleString()}
                      </div>
                      <div className="text-sm text-slate-600">포인트</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {parseFloat(user.totalCarbonSaved.toString()).toLocaleString()}
                      </div>
                      <div className="text-sm text-slate-600">탄소절감(kg)</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {userMaterials.length}
                      </div>
                      <div className="text-sm text-slate-600">등록 자재</div>
                    </div>
                  </div>
                </div>
              </div>
              <Button onClick={handleEditToggle} variant="outline">
                {isEditing ? <Save className="w-4 h-4 mr-2" /> : <Edit className="w-4 h-4 mr-2" />}
                {isEditing ? "저장" : "편집"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">프로필</TabsTrigger>
            <TabsTrigger value="materials">내 자재</TabsTrigger>
            <TabsTrigger value="transport">운반 내역</TabsTrigger>
            <TabsTrigger value="stats">통계</TabsTrigger>
          </TabsList>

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
                    가입일: {formatDate(user.createdAt)}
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
                    {userMaterials.map((material: any) => (
                      <MaterialCard
                        key={material.id}
                        material={material}
                        onRequest={() => console.log("Material request:", material.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <Package className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>등록한 자재가 없습니다</p>
                    {user.userType === "donor" && (
                      <Button asChild className="mt-4">
                        <a href="/upload">자재 등록하기</a>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transport Tab */}
          <TabsContent value="transport">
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
                    {userTransports.map((transport: any) => (
                      <div key={transport.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-medium">운반 요청 #{transport.id.slice(0, 8)}</h3>
                          <Badge variant="outline">{transport.status}</Badge>
                        </div>
                        <div className="text-sm text-slate-600 space-y-1">
                          <div>거리: {transport.distance}km</div>
                          <div>비용: {formatCurrency(parseInt(transport.cost))}</div>
                          <div>차량: {transport.vehicleType}</div>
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

          {/* Stats Tab */}
          <TabsContent value="stats">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    활동 통계
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>레벨 진행도</span>
                    <span className="text-sm text-slate-600">{getLevelName(user.level)}</span>
                  </div>
                  <Progress value={Math.min((user.carbonPoints / 1000) * 100, 100)} />
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-green-600">
                        {user.carbonPoints.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-600">현재 포인트</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-blue-600">
                        {parseFloat(user.totalCarbonSaved.toString()).toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-600">총 탄소절감</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="w-5 h-5" />
                    성과 배지
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <Award className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                      <div className="text-sm font-medium">환경 보호자</div>
                      <div className="text-xs text-slate-600">탄소 절감 달성</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <Leaf className="w-8 h-8 mx-auto mb-2 text-green-500" />
                      <div className="text-sm font-medium">재활용 전문가</div>
                      <div className="text-xs text-slate-600">자재 재활용 참여</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}