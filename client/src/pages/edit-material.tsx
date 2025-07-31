import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea"; 
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Material } from "@shared/schema";
import {
  ArrowLeft,
  Package,
  MapPin,
  Calendar,
  Save,
  AlertCircle,
  CheckCircle
} from "lucide-react";

// Material categories with Korean names
const MATERIAL_CATEGORIES = [
  { value: "토목자재", label: "토목자재" },
  { value: "건축자재", label: "건축자재" },
  { value: "인테리어자재", label: "인테리어자재" },
  { value: "조경자재", label: "조경자재" },
  { value: "기타", label: "기타" },
];

const MATERIAL_CONDITIONS = [
  { value: "excellent", label: "최상" },
  { value: "good", label: "양호" },
  { value: "fair", label: "보통" },
  { value: "poor", label: "불량" },
];

export default function EditMaterial() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Get material ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const materialId = urlParams.get('id');

  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    customMaterial: "",
    condition: "",
    quantity: 1,
    description: "",
    specifications: "",
    pickupLocation: "",
    contactInfo: "",
    availableUntil: "",
  });

  // Fetch material data
  const { data: material, isLoading } = useQuery<Material>({
    queryKey: ["/api/materials", materialId],
    queryFn: async () => {
      const response = await fetch(`/api/materials/${materialId}`);
      if (!response.ok) {
        throw new Error('자재 정보를 불러올 수 없습니다');
      }
      return response.json();
    },
    enabled: !!materialId,
  });

  // Initialize form with material data
  useEffect(() => {
    if (material) {
      setEditForm({
        name: material.title || "",
        category: material.category || "",
        customMaterial: material.customMaterial || "",
        condition: material.condition || "",
        quantity: material.volume ? parseInt(material.volume) : 1,
        description: material.description || "",
        specifications: material.specifications || "",
        pickupLocation: material.pickupLocation || "",
        contactInfo: material.contactInfo || "",
        availableUntil: material.availableUntil ? new Date(material.availableUntil).toISOString().split('T')[0] : "",
      });
    }
  }, [material]);

  // Update material mutation
  const updateMaterialMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("PUT", `/api/materials/${materialId}`, {
        title: data.name,
        category: data.category,
        customMaterial: data.customMaterial,
        condition: data.condition,
        volume: data.quantity.toString(),
        description: data.description,
        specifications: data.specifications,
        pickupLocation: data.pickupLocation,
        contactInfo: data.contactInfo,
        availableUntil: data.availableUntil ? new Date(data.availableUntil).toISOString() : null,
      });
    },
    onSuccess: () => {
      toast({
        title: "수정 완료",
        description: "자재 정보가 성공적으로 수정되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/materials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/materials"] });
      // Redirect to my-page materials tab
      setLocation("/my-page?tab=materials");
    },
    onError: (error: any) => {
      toast({
        title: "수정 실패",
        description: error.message || "자재 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!editForm.name.trim()) {
      toast({
        title: "입력 오류",
        description: "자재명을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (!editForm.category) {
      toast({
        title: "입력 오류",
        description: "자재 카테고리를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (editForm.category === "기타" && !editForm.customMaterial.trim()) {
      toast({
        title: "입력 오류",
        description: "기타 자재의 구체적인 이름을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (!editForm.condition) {
      toast({
        title: "입력 오류",
        description: "자재 상태를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (editForm.quantity < 1) {
      toast({
        title: "입력 오류",
        description: "수량은 1개 이상이어야 합니다.",
        variant: "destructive",
      });
      return;
    }

    updateMaterialMutation.mutate(editForm);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!materialId) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-800 mb-2">잘못된 접근</h2>
            <p className="text-slate-600 mb-4">수정할 자재 ID가 없습니다.</p>
            <Button onClick={() => setLocation("/my-page")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              마이페이지로 돌아가기
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-1/4"></div>
            <div className="h-64 bg-slate-200 rounded"></div>
            <div className="h-32 bg-slate-200 rounded"></div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!material) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-800 mb-2">자재를 찾을 수 없습니다</h2>
            <p className="text-slate-600 mb-4">요청하신 자재가 존재하지 않거나 삭제되었습니다.</p>
            <Button onClick={() => setLocation("/my-page")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              마이페이지로 돌아가기
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Header />
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button 
              variant="outline" 
              onClick={() => setLocation("/my-page")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              마이페이지
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-slate-800">자재 수정</h1>
              <p className="text-slate-600">등록된 자재 정보를 수정하세요</p>
            </div>
          </div>
          
          {/* Material Info Badge */}
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4" />
              <span>자재 ID: {material.id}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>등록일: {formatDate(material.createdAt || "")}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                기본 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name">자재명 *</Label>
                  <Input
                    id="name"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="예: H빔, 철근, 시멘트 등"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">카테고리 *</Label>
                  <Select
                    value={editForm.category}
                    onValueChange={(value) => setEditForm({ ...editForm, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="카테고리 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_CATEGORIES.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {editForm.category === "기타" && (
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="customMaterial">구체적인 자재명 *</Label>
                    <Input
                      id="customMaterial"
                      value={editForm.customMaterial}
                      onChange={(e) => setEditForm({ ...editForm, customMaterial: e.target.value })}
                      placeholder="구체적인 자재 이름을 입력해주세요"
                      required={editForm.category === "기타"}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="condition">상태 *</Label>
                  <Select
                    value={editForm.condition}
                    onValueChange={(value) => setEditForm({ ...editForm, condition: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="상태 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_CONDITIONS.map((condition) => (
                        <SelectItem key={condition.value} value={condition.value}>
                          {condition.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">수량 (개) *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={editForm.quantity}
                    onChange={(e) => setEditForm({ ...editForm, quantity: parseInt(e.target.value) || 1 })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">설명</Label>
                <Textarea
                  id="description"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  placeholder="자재에 대한 상세 설명을 입력해주세요"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="specifications">규격/사양</Label>
                <Textarea
                  id="specifications"
                  value={editForm.specifications}
                  onChange={(e) => setEditForm({ ...editForm, specifications: e.target.value })}
                  placeholder="자재의 규격, 사양, 크기 등을 입력해주세요"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location & Contact */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                위치 및 연락처
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="pickupLocation">픽업 위치</Label>
                <Input
                  id="pickupLocation"
                  value={editForm.pickupLocation}
                  onChange={(e) => setEditForm({ ...editForm, pickupLocation: e.target.value })}
                  placeholder="자재를 픽업할 수 있는 주소를 입력해주세요"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactInfo">연락처</Label>
                <Input
                  id="contactInfo"
                  value={editForm.contactInfo}
                  onChange={(e) => setEditForm({ ...editForm, contactInfo: e.target.value })}
                  placeholder="연락 가능한 전화번호를 입력해주세요"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="availableUntil">이용 가능 기한</Label>
                <Input
                  id="availableUntil"
                  type="date"
                  value={editForm.availableUntil}
                  onChange={(e) => setEditForm({ ...editForm, availableUntil: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Current Status Info */}
          <Card>
            <CardHeader>
              <CardTitle>현재 자재 상태</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="font-medium">등록 완료</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    이 자재는 현재 활성 상태이며 다른 사용자들이 볼 수 있습니다.
                  </p>
                </div>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  활성
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Action Buttons */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/my-page")}
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={updateMaterialMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {updateMaterialMutation.isPending ? (
                <>저장 중...</>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  수정 완료
                </>
              )}
            </Button>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}