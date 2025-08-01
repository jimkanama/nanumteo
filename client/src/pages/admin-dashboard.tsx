import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
// Note: Table component not available, will use simple table structure
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Settings,
  Users,
  ShoppingCart,
  Package,
  Plus,
  Edit,
  Trash2,
  Eye,
  UserCheck,
  UserX,
  BarChart3,
  Activity,
  Calendar,
  MapPin
} from "lucide-react";
import type { User, ShopItem } from "@shared/schema";

const shopItemSchema = z.object({
  name: z.string().min(1, "상품명을 입력해주세요"),
  description: z.string().optional(),
  category: z.string().min(1, "카테고리를 선택해주세요"),
  pointsCost: z.number().min(1, "포인트 비용을 입력해주세요"),
  image: z.string().optional(),
  stock: z.number().optional(),
  available: z.boolean().default(true),
});

type ShopItemFormData = z.infer<typeof shopItemSchema>;

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<any | null>(null);
  const [editingShopItem, setEditingShopItem] = useState<ShopItem | null>(null);
  const [showShopItemDialog, setShowShopItemDialog] = useState(false);
  const { toast } = useToast();

  // Shop item form
  const shopItemForm = useForm<ShopItemFormData>({
    resolver: zodResolver(shopItemSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      pointsCost: 0,
      image: "",
      stock: 0,
      available: true,
    },
  });

  // Queries
  const { data: adminStats } = useQuery({
    queryKey: ["/api/admin/stats"],
  });

  const { data: users } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  const { data: shopItems } = useQuery({
    queryKey: ["/api/admin/shop-items"],
  });

  // User statistics query
  const { data: userStats } = useQuery({
    queryKey: ["/api/admin/user-stats"],
  });

  // Mutations
  const createShopItemMutation = useMutation({
    mutationFn: async (data: ShopItemFormData) => {
      return apiRequest("POST", "/api/admin/shop-items", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shop-items"] });
      toast({
        title: "상품 등록 완료",
        description: "새 상품이 성공적으로 등록되었습니다.",
      });
      setShowShopItemDialog(false);
      shopItemForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "등록 실패",
        description: error.message || "상품 등록 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const updateShopItemMutation = useMutation({
    mutationFn: async (data: ShopItemFormData & { id: string }) => {
      return apiRequest("PUT", `/api/admin/shop-items/${data.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shop-items"] });
      toast({
        title: "상품 수정 완료",
        description: "상품 정보가 성공적으로 수정되었습니다.",
      });
      setShowShopItemDialog(false);
      setEditingShopItem(null);
      shopItemForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "수정 실패",
        description: error.message || "상품 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const deleteShopItemMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/shop-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shop-items"] });
      toast({
        title: "상품 삭제 완료",
        description: "상품이 성공적으로 삭제되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "삭제 실패",
        description: error.message || "상품 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const updateUserStatusMutation = useMutation({
    mutationFn: async ({ userId, action }: { userId: string; action: 'activate' | 'deactivate' }) => {
      return apiRequest("POST", `/api/admin/users/${userId}/${action}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "사용자 상태 변경 완료",
        description: "사용자 상태가 성공적으로 변경되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "상태 변경 실패",
        description: error.message || "사용자 상태 변경 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const onSubmitShopItem = (data: ShopItemFormData) => {
    if (editingShopItem) {
      updateShopItemMutation.mutate({ ...data, id: editingShopItem.id });
    } else {
      createShopItemMutation.mutate(data);
    }
  };

  const handleEditShopItem = (item: ShopItem) => {
    setEditingShopItem(item);
    shopItemForm.reset({
      name: item.name,
      description: item.description || "",
      category: item.category,
      pointsCost: item.pointsCost,
      image: item.image || "",
      stock: item.stock || 0,
      available: item.available ?? true,
    });
    setShowShopItemDialog(true);
  };

  const handleNewShopItem = () => {
    setEditingShopItem(null);
    shopItemForm.reset();
    setShowShopItemDialog(true);
  };

  const getCategoryLabel = (category: string) => {
    const categories = {
      voucher: "상품권",
      eco_product: "친환경 제품",
      donation: "기부",
      education: "교육"
    };
    return categories[category as keyof typeof categories] || category;
  };

  const getUserTypeLabel = (userType: string) => {
    const types = {
      donor: "기증자",
      beneficiary: "수혜자",
      admin: "관리자"
    };
    return types[userType as keyof typeof types] || userType;
  };

  const getUserLevelBadge = (level: string) => {
    const levelConfig = {
      bronze: { label: "브론즈", color: "bg-amber-100 text-amber-800" },
      silver: { label: "실버", color: "bg-gray-100 text-gray-800" },
      gold: { label: "골드", color: "bg-yellow-100 text-yellow-800" },
      platinum: { label: "플래티넘", color: "bg-purple-100 text-purple-800" }
    };
    const config = levelConfig[level as keyof typeof levelConfig] || levelConfig.bronze;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">관리자 대시보드</h1>
          <p className="text-gray-600 mt-2">시스템 관리 및 설정</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              대시보드
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              회원 관리
            </TabsTrigger>
            <TabsTrigger value="shop" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              포인트샵 관리
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              설정
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">총 사용자</p>
                      <p className="text-2xl font-bold">{adminStats?.totalUsers || 0}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">총 자재</p>
                      <p className="text-2xl font-bold">{adminStats?.totalMaterials || 0}</p>
                    </div>
                    <Package className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">포인트샵 상품</p>
                      <p className="text-2xl font-bold">{adminStats?.totalShopItems || 0}</p>
                    </div>
                    <ShoppingCart className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">총 탄소 절감</p>
                      <p className="text-2xl font-bold">{adminStats?.totalCarbonSaved || 0}kg</p>
                    </div>
                    <Activity className="h-8 w-8 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Management Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>회원 관리</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">닉네임</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">이메일</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">전화번호</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">주소</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">등록수</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">요청수</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">포인트</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">탄소절감량</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">레벨</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">가입일</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">상세보기</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users?.map((user: User) => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.nickname}</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{user.phone}</td>
                          <td className="px-4 py-4 text-sm text-gray-500 max-w-xs truncate" title={user.address}>
                            {user.address?.substring(0, 20)}{user.address?.length > 20 ? '...' : ''}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{userStats?.[user.id]?.materialCount || 0}개</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{userStats?.[user.id]?.requestCount || 0}개</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{user.carbonPoints?.toLocaleString() || 0}P</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{parseFloat(user.totalCarbonSaved || '0').toLocaleString()}kg</td>
                          <td className="px-4 py-4 whitespace-nowrap">{getUserLevelBadge(user.level)}</td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString('ko-KR') : '-'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedUser(user)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              상세보기
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shop Management Tab */}
          <TabsContent value="shop" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>포인트샵 상품 관리</CardTitle>
                  <Button onClick={handleNewShopItem}>
                    <Plus className="h-4 w-4 mr-2" />
                    상품 추가
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">상품명</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">카테고리</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">포인트 비용</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">재고</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">상태</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">작업</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {shopItems?.map((item: ShopItem) => (
                        <tr key={item.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getCategoryLabel(item.category)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.pointsCost.toLocaleString()}P</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.stock || '무제한'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge variant={item.available ? "default" : "secondary"}>
                              {item.available ? "판매중" : "판매중지"}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditShopItem(item)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteShopItemMutation.mutate(item.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>시스템 설정</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">시스템 설정 기능은 준비 중입니다.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Shop Item Dialog */}
        <Dialog open={showShopItemDialog} onOpenChange={setShowShopItemDialog}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingShopItem ? "상품 수정" : "상품 추가"}
              </DialogTitle>
            </DialogHeader>
            <Form {...shopItemForm}>
              <form onSubmit={shopItemForm.handleSubmit(onSubmitShopItem)} className="space-y-4">
                <FormField
                  control={shopItemForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>상품명</FormLabel>
                      <FormControl>
                        <Input placeholder="상품명을 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>설명</FormLabel>
                      <FormControl>
                        <Textarea placeholder="상품 설명을 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>카테고리</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="카테고리를 선택하세요" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="voucher">상품권</SelectItem>
                          <SelectItem value="eco_product">친환경 제품</SelectItem>
                          <SelectItem value="donation">기부</SelectItem>
                          <SelectItem value="education">교육</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="pointsCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>포인트 비용</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="포인트 비용을 입력하세요" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>재고 수량 (선택사항)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="재고 수량 (빈 값은 무제한)" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="image"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>이미지 URL (선택사항)</FormLabel>
                      <FormControl>
                        <Input placeholder="이미지 URL을 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={shopItemForm.control}
                  name="available"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>판매 가능</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createShopItemMutation.isPending || updateShopItemMutation.isPending}>
                    {editingShopItem ? "수정" : "추가"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Material Detail Dialog */}
        <Dialog open={!!selectedMaterial} onOpenChange={(open) => !open && setSelectedMaterial(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                자재 상세 정보
              </DialogTitle>
            </DialogHeader>
            {selectedMaterial && (
              <div className="space-y-6">
                {/* Material Header */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h2 className="text-xl font-bold text-gray-900 mb-2">
                        {selectedMaterial.name || selectedMaterial.title}
                      </h2>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="text-sm">
                          {selectedMaterial.category}
                        </Badge>
                        <Badge 
                          variant={selectedMaterial.status === 'available' ? 'default' : 'secondary'}
                          className={selectedMaterial.status === 'available' ? 'bg-green-500' : 'bg-blue-500'}
                        >
                          {selectedMaterial.status === 'available' ? '사용 가능' : '나눔 완료'}
                        </Badge>
                      </div>
                      {selectedMaterial.description && (
                        <p className="text-gray-700 text-sm leading-relaxed">
                          {selectedMaterial.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Material Images */}
                {selectedMaterial.images && selectedMaterial.images.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Eye className="h-5 w-5" />
                        자재 이미지
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {selectedMaterial.images.map((image: string, index: number) => (
                          <div key={index} className="relative group">
                            <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                              <img
                                src={image}
                                alt={`${selectedMaterial.name || selectedMaterial.title} 이미지 ${index + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMDAgMTAwQzE3Ny45MDkgMTAwIDE2MCAuMTczNyAxNjAgMTQwVjI2MEMxNjAgMjc5LjgyNiAxNzcuOTA5IDMwMCAyMDAgMzAwSDIwMEMyMjIuMDkxIDMwMCAyNDAgMjc5LjgyNiAyNDAgMjYwVjE0MEMyNDAgMTIwLjE3NCAyMjIuMDkxIDEwMCAyMDAgMTAwWiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNMTgwIDIwMEMxODAgMTg4Ljk1NCAxODguOTU0IDE4MCAyMDAgMTgwQzIxMS4wNDYgMTgwIDIyMCAxODguOTU0IDIyMCAyMDBDMjIwIDIxMS4wNDYgMjExLjA0NiAyMjAgMjAwIDIyMEMxODguOTU0IDIyMCAxODAgMjExLjA0NiAxODAgMjAwWiIgZmlsbD0iI0Y5RkFGQiIvPgo8L3N2Zz4K';
                                }}
                              />
                            </div>
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
                              <Button
                                variant="secondary"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                onClick={() => window.open(image, '_blank')}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                원본 보기
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-3 text-center">
                        이미지를 클릭하면 원본 크기로 확인할 수 있습니다.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Alternative: Single Image Display */}
                {selectedMaterial.image && !selectedMaterial.images && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Eye className="h-5 w-5" />
                        자재 이미지
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="relative group max-w-md mx-auto">
                        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                          <img
                            src={selectedMaterial.image}
                            alt={selectedMaterial.name || selectedMaterial.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMDAgMTAwQzE3Ny45MDkgMTAwIDE2MCAuMTczNyAxNjAgMTQwVjI2MEMxNjAgMjc5LjgyNiAxNzcuOTA5IDMwMCAyMDAgMzAwSDIwMEMyMjIuMDkxIDMwMCAyNDAgMjc5LjgyNiAyNDAgMjYwVjE0MEMyNDAgMTIwLjE3NCAyMjIuMDkxIDEwMCAyMDAgMTAwWiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNMTgwIDIwMEMxODAgMTg4Ljk1NCAxODguOTU0IDE4MCAyMDAgMTgwQzIxMS4wNDYgMTgwIDIyMCAxODguOTU0IDIyMCAyMDBDMjIwIDIxMS4wNDYgMjExLjA0NiAyMjAgMjAwIDIyMEMxODguOTU0IDIyMCAxODAgMjExLjA0NiAxODAgMjAwWiIgZmlsbD0iI0Y5RkFGQiIvPgo8L3N2Zz4K';
                            }}
                          />
                        </div>
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            onClick={() => window.open(selectedMaterial.image, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            원본 보기
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-3 text-center">
                        이미지를 클릭하면 원본 크기로 확인할 수 있습니다.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Material Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">기본 정보</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-600">상태:</span>
                        <span className="font-semibold">{selectedMaterial.condition}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-600">수량:</span>
                        <span className="font-semibold">{selectedMaterial.volume}개</span>
                      </div>
                      {selectedMaterial.weight && (
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-600">무게:</span>
                          <span className="font-semibold">{selectedMaterial.weight}kg</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-600">포인트:</span>
                        <span className="font-semibold text-green-600">{selectedMaterial.points}P</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">위치 정보</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {selectedMaterial.location && (
                        <>
                          <div className="flex justify-between items-start">
                            <span className="font-medium text-gray-600">주소:</span>
                            <span className="text-right max-w-xs text-sm">
                              {selectedMaterial.location.address}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-600">위도:</span>
                            <span className="text-sm font-mono">{selectedMaterial.location.lat}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-600">경도:</span>
                            <span className="text-sm font-mono">{selectedMaterial.location.lng}</span>
                          </div>
                        </>
                      )}
                      {selectedMaterial.contactInfo && (
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-600">연락처:</span>
                          <span className="text-sm">{selectedMaterial.contactInfo}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Environmental Impact */}
                {selectedMaterial.carbonSavings && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Activity className="h-5 w-5 text-green-600" />
                        환경 영향
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-green-800">탄소 절감량:</span>
                          <span className="text-lg font-bold text-green-600">
                            {parseFloat(selectedMaterial.carbonSavings).toLocaleString()}kg CO₂
                          </span>
                        </div>
                        <p className="text-sm text-green-700 mt-2">
                          이 자재의 재활용을 통해 환경보호에 기여하고 있습니다.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Technical Specifications */}
                {selectedMaterial.specifications && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">기술 사양</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                          {selectedMaterial.specifications}
                        </pre>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Dates */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">일정 정보</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-600">등록일:</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        {new Date(selectedMaterial.createdAt).toLocaleDateString('ko-KR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    {selectedMaterial.updatedAt && selectedMaterial.updatedAt !== selectedMaterial.createdAt && (
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-600">수정일:</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-gray-500" />
                          {new Date(selectedMaterial.updatedAt).toLocaleDateString('ko-KR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* User Detail Dialog */}
        <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>회원 상세 정보</DialogTitle>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">기본 정보</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">이름:</span>
                        <span>{selectedUser.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">닉네임:</span>
                        <span>{selectedUser.nickname}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">이메일:</span>
                        <span>{selectedUser.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">전화번호:</span>
                        <span>{selectedUser.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">사용자 유형:</span>
                        <Badge variant={selectedUser.userType === 'admin' ? 'destructive' : 'default'}>
                          {getUserTypeLabel(selectedUser.userType)}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">가입일:</span>
                        <span>{selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString('ko-KR') : '-'}</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">위치 정보</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">주소:</span>
                        <span className="text-right max-w-xs">{selectedUser.address || '-'}</span>
                      </div>
                      {selectedUser.location && (
                        <>
                          <div className="flex justify-between">
                            <span className="font-medium text-gray-600">위도:</span>
                            <span>{selectedUser.location.lat}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-medium text-gray-600">경도:</span>
                            <span>{selectedUser.location.lng}</span>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Activity Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">활동 통계</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">등록한 자재:</span>
                        <span className="font-bold text-blue-600">{userStats?.[selectedUser.id]?.materialCount || 0}개</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">나눔 요청:</span>
                        <span className="font-bold text-green-600">{userStats?.[selectedUser.id]?.requestCount || 0}개</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">완료된 나눔:</span>
                        <span className="font-bold text-purple-600">{userStats?.[selectedUser.id]?.completedRequests || 0}개</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">포인트 & 레벨</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">현재 포인트:</span>
                        <span className="font-bold text-orange-600">{selectedUser.carbonPoints?.toLocaleString() || 0}P</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">레벨:</span>
                        {getUserLevelBadge(selectedUser.level)}
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">총 탄소 절감:</span>
                        <span className="font-bold text-emerald-600">{parseFloat(selectedUser.totalCarbonSaved || '0').toLocaleString()}kg</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">계정 상태</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">이메일 인증:</span>
                        <Badge variant={selectedUser.isEmailVerified ? 'default' : 'destructive'}>
                          {selectedUser.isEmailVerified ? '인증됨' : '미인증'}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">계정 상태:</span>
                        <Badge variant={selectedUser.isEmailVerified ? 'default' : 'secondary'}>
                          {selectedUser.isEmailVerified ? '활성' : '비활성'}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">최근 업데이트:</span>
                        <span>{selectedUser.updatedAt ? new Date(selectedUser.updatedAt).toLocaleDateString('ko-KR') : '-'}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Materials - Card Layout */}
                {userStats?.[selectedUser.id]?.recentMaterials && userStats[selectedUser.id].recentMaterials.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        최근 등록한 자재
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {userStats[selectedUser.id].recentMaterials.slice(0, 6).map((material: any) => (
                          <div 
                            key={material.id} 
                            className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer hover:border-blue-300"
                            onClick={() => setSelectedMaterial(material)}
                          >
                            {/* Material Header */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900 text-sm truncate" title={material.name}>
                                  {material.name || material.title}
                                </h4>
                                <div className="flex items-center gap-1 mt-1">
                                  <Badge variant="secondary" className="text-xs px-2 py-0.5">
                                    {material.category}
                                  </Badge>
                                </div>
                              </div>
                              <div className="ml-2">
                                {material.status === 'available' ? (
                                  <div className="w-2 h-2 bg-green-500 rounded-full" title="사용 가능"></div>
                                ) : material.status === 'shared' ? (
                                  <div className="w-2 h-2 bg-blue-500 rounded-full" title="나눔 완료"></div>
                                ) : (
                                  <div className="w-2 h-2 bg-gray-400 rounded-full" title="상태 불명"></div>
                                )}
                              </div>
                            </div>

                            {/* Material Details */}
                            <div className="space-y-2 text-xs text-gray-600">
                              {material.condition && (
                                <div className="flex items-center justify-between">
                                  <span>상태:</span>
                                  <span className="font-medium">{material.condition}</span>
                                </div>
                              )}
                              {material.volume && (
                                <div className="flex items-center justify-between">
                                  <span>수량:</span>
                                  <span className="font-medium">{material.volume}개</span>
                                </div>
                              )}
                              {material.weight && (
                                <div className="flex items-center justify-between">
                                  <span>무게:</span>
                                  <span className="font-medium">{material.weight}kg</span>
                                </div>
                              )}
                              {material.points && (
                                <div className="flex items-center justify-between">
                                  <span>포인트:</span>
                                  <span className="font-medium text-green-600">{material.points}P</span>
                                </div>
                              )}
                            </div>

                            {/* Material Footer */}
                            <div className="mt-3 pt-3 border-t border-gray-100">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1 text-gray-500">
                                  <Calendar className="h-3 w-3" />
                                  <span>{new Date(material.createdAt).toLocaleDateString('ko-KR')}</span>
                                </div>
                                {material.location && (
                                  <div className="flex items-center gap-1 text-gray-500">
                                    <MapPin className="h-3 w-3" />
                                    <span className="truncate max-w-16" title={material.location.address}>
                                      {material.location.address?.split(' ').slice(-1)[0] || '위치'}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Show more materials if available */}
                      {userStats[selectedUser.id].recentMaterials.length > 6 && (
                        <div className="mt-4 text-center">
                          <p className="text-sm text-gray-500">
                            총 {userStats[selectedUser.id].recentMaterials.length}개의 자재 중 최근 6개만 표시됩니다.
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
}