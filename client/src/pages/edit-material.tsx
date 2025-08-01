import { useState, useEffect, useRef } from "react";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
  CheckCircle,
  Camera,
  Upload,
  X,
  Image as ImageIcon,
  Trash2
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
  
  // Image handling refs and states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [currentImages, setCurrentImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  
  // Get material ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const materialId = urlParams.get('id');

  // Image handling functions
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setNewImages(prev => [...prev, ...files.slice(0, 5 - prev.length - currentImages.length + imagesToDelete.length)]);
      setIsImageDialogOpen(false);
    }
  };

  const handleCameraCapture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setNewImages(prev => [...prev, ...files.slice(0, 5 - prev.length - currentImages.length + imagesToDelete.length)]);
      setIsImageDialogOpen(false);
    }
  };

  const removeCurrentImage = (imageUrl: string) => {
    setCurrentImages(prev => prev.filter(img => img !== imageUrl));
    setImagesToDelete(prev => [...prev, imageUrl]);
  };

  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const triggerCameraCapture = () => {
    cameraInputRef.current?.click();
  };

  const [editForm, setEditForm] = useState({
    name: "",
    materialName: "",
    category: "",
    customMaterial: "",
    condition: "",
    quantity: 1,
    estimatedWeight: "",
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
        materialName: material.materialName || material.title || "",
        category: material.category || "",
        customMaterial: material.customMaterial || "",
        condition: material.condition || "",
        quantity: material.quantity ? parseInt(material.quantity.toString()) : (material.volume ? parseInt(material.volume) : 1),
        estimatedWeight: material.estimatedWeight || material.weight || "",
        description: material.description || "",
        specifications: material.specifications || "",
        pickupLocation: material.pickupLocation || "",
        contactInfo: material.contactInfo || "",
        availableUntil: material.availableUntil ? new Date(material.availableUntil).toISOString().split('T')[0] : "",
      });
      
      // Initialize current images from material data
      if (material.images && Array.isArray(material.images)) {
        setCurrentImages(material.images);
      } else {
        setCurrentImages([]);
      }
    }
  }, [material]);

  // Update material mutation
  const updateMaterialMutation = useMutation({
    mutationFn: async (data: any) => {
      // Create FormData for multipart form submission
      const formData = new FormData();
      
      // Add text fields
      formData.append('title', data.name);
      formData.append('materialName', data.materialName || data.name);
      formData.append('category', data.category);
      formData.append('customMaterial', data.customMaterial || '');
      formData.append('condition', data.condition);
      formData.append('quantity', data.quantity.toString());
      formData.append('volume', data.quantity.toString()); // Keep for backward compatibility
      formData.append('estimatedWeight', data.estimatedWeight || '');
      formData.append('description', data.description || '');
      formData.append('specifications', data.specifications || '');
      formData.append('pickupLocation', data.pickupLocation || '');
      formData.append('contactInfo', data.contactInfo || '');
      formData.append('availableUntil', data.availableUntil ? new Date(data.availableUntil).toISOString() : '');
      
      // Add image management data
      formData.append('imagesToDelete', JSON.stringify(imagesToDelete));
      
      // Add new image files
      newImages.forEach((file, index) => {
        formData.append(`newImages`, file);
      });

      // Use fetch for FormData upload instead of apiRequest
      const response = await fetch(`/api/materials/${materialId}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '자재 수정에 실패했습니다');
      }

      return response.json();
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
    if (!editForm.materialName.trim()) {
      toast({
        title: "입력 오류",
        description: "품명을 입력해주세요.",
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
                  <Label htmlFor="category">자재종류 *</Label>
                  <Select
                    value={editForm.category}
                    onValueChange={(value) => setEditForm({ ...editForm, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="자재종류 선택" />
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

                <div className="space-y-2">
                  <Label htmlFor="materialName">품명 *</Label>
                  <Input
                    id="materialName"
                    value={editForm.materialName}
                    onChange={(e) => setEditForm({ ...editForm, materialName: e.target.value })}
                    placeholder="예: H빔, 철근, 시멘트 등"
                    required
                  />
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

                <div className="space-y-2">
                  <Label htmlFor="estimatedWeight">예상무게 (kg)</Label>
                  <Input
                    id="estimatedWeight"
                    value={editForm.estimatedWeight}
                    onChange={(e) => setEditForm({ ...editForm, estimatedWeight: e.target.value })}
                    placeholder="예: 150"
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

          {/* 이미지 관리 섹션 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                자재 사진 관리
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 현재 이미지들 */}
              {currentImages.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">기존 사진</Label>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {currentImages.map((imageUrl, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={imageUrl}
                          alt={`자재 사진 ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={() => removeCurrentImage(imageUrl)}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 새로 추가된 이미지들 */}
              {newImages.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">새로 추가된 사진</Label>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {newImages.map((file, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`새 사진 ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border-2 border-green-200"
                        />
                        <button
                          type="button"
                          onClick={() => removeNewImage(index)}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 이미지 추가 버튼들 */}
              {(currentImages.length + newImages.length - imagesToDelete.length) < 5 && (
                <div className="flex gap-3">
                  <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
                    <DialogTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex items-center gap-2 font-medium"
                      >
                        <ImageIcon className="h-4 w-4" />
                        사진 추가
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>사진 추가 방법 선택</DialogTitle>
                        <DialogDescription>
                          카메라로 촬영하거나 갤러리에서 사진을 선택하세요.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="flex flex-col gap-3">
                        <Button
                          onClick={triggerCameraCapture}
                          className="flex items-center justify-center gap-2 h-12 font-medium"
                        >
                          <Camera className="h-5 w-5" />
                          카메라로 촬영
                        </Button>
                        <Button
                          onClick={triggerFileUpload}
                          variant="outline"
                          className="flex items-center justify-center gap-2 h-12 font-medium"
                        >
                          <Upload className="h-5 w-5" />
                          갤러리에서 선택
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Hidden file inputs */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleCameraCapture}
                    className="hidden"
                  />
                </div>
              )}

              <p className="text-xs text-gray-500">
                * 최대 5장까지 업로드 가능합니다. 현재 {currentImages.length + newImages.length - imagesToDelete.length}장 등록됨
              </p>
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