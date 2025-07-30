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
  Activity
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
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">사용자명</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">이메일</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">유형</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">레벨</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">포인트</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">가입일</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">작업</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users?.map((user: User) => (
                        <tr key={user.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getUserTypeLabel(user.userType)}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{getUserLevelBadge(user.level)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.carbonPoints?.toLocaleString() || 0}P</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString('ko-KR') : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUser(user)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateUserStatusMutation.mutate({ 
                                  userId: user.id, 
                                  action: user.isEmailVerified ? 'deactivate' : 'activate' 
                                })}
                              >
                                {user.isEmailVerified ? (
                                  <UserX className="h-4 w-4 text-red-600" />
                                ) : (
                                  <UserCheck className="h-4 w-4 text-green-600" />
                                )}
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
      </main>
      <Footer />
    </div>
  );
}