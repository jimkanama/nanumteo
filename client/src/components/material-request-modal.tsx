import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Truck, MapPin, Clock, Phone, Package, User, Eye, Info } from "lucide-react";

const requestSchema = z.object({
  message: z.string().optional(),
  requestedQuantity: z.coerce.number().min(0.1, "요청 수량을 입력해주세요"),
  contactInfo: z.string().min(1, "연락처를 입력해주세요"),
  preferredPickupDate: z.string().optional(),
  transportOption: z.enum(["self", "delivery"]).default("self"),
  requesterLocation: z.object({
    address: z.string().min(1, "주소를 입력해주세요"),
    lat: z.number(),
    lng: z.number(),
  }).optional(),
});

type RequestFormData = z.infer<typeof requestSchema>;

interface MaterialRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: {
    id: string;
    title: string;
    category: string;
    volume: string;
    location: { address: string; lat: number; lng: number };
    userId: string;
    condition: string;
    description?: string;
    specifications?: string;
    imageUrl?: string;
    contactInfo?: string;
    materialName?: string;
    quantity?: string;
    estimatedWeight?: string;
  };
}

// 자재 상태 한국어 변환 함수
const getConditionLabel = (condition: string) => {
  const conditionMap: { [key: string]: string } = {
    'new': '새제품',
    'like-new': '거의 새것',
    'good': '양호',
    'fair': '보통',
    'poor': '불량'
  };
  return conditionMap[condition] || condition;
};

export default function MaterialRequestModal({ isOpen, onClose, material }: MaterialRequestModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);
  const [showMaterialDetails, setShowMaterialDetails] = useState(false);

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      message: "",
      requestedQuantity: parseFloat(material.volume) || 1,
      contactInfo: "",
      preferredPickupDate: "",
      transportOption: "self",
    },
  });

  const transportOption = form.watch("transportOption");

  // Calculate transport cost when transport option changes
  const calculateTransportCost = async (requesterLocation: any) => {
    try {
      const response = await apiRequest("POST", "/api/transport/calculate-cost", {
        pickup: material.location,
        delivery: requesterLocation,
        vehicleType: "medium", // Default vehicle type
      });
      const data = await response.json();
      setEstimatedCost(data.estimatedCost);
    } catch (error) {
      console.error("Cost calculation error:", error);
    }
  };

  const requestMutation = useMutation({
    mutationFn: async (data: RequestFormData) => {
      const payload: any = {
        materialId: material.id,
        providerId: material.userId,
        message: data.message || "",
        requestedQuantity: data.requestedQuantity.toString(), // Convert to string
        contactInfo: data.contactInfo,
      };

      // Only include optional fields if they exist
      if (data.requesterLocation) {
        payload.requesterLocation = data.requesterLocation;
      }

      if (data.preferredPickupDate) {
        payload.preferredPickupDate = data.preferredPickupDate;
      }

      return apiRequest("POST", "/api/material-requests", payload);
    },
    onSuccess: () => {
      toast({
        title: "나눔 요청 완료",
        description: "자재 제공자에게 나눔 요청이 전송되었습니다. 곧 연락이 갈 예정입니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/material-requests"] });
      onClose();
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "요청 실패",
        description: error.message || "나눔 요청 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "위치 서비스 불가능",
        description: "브라우저에서 위치 서비스를 지원하지 않습니다.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Reverse geocoding to get address (mock implementation)
        const address = `위도 ${latitude.toFixed(4)}, 경도 ${longitude.toFixed(4)}`;
        
        const location = {
          address,
          lat: latitude,
          lng: longitude,
        };
        
        form.setValue("requesterLocation", location);
        
        if (transportOption === "delivery") {
          await calculateTransportCost(location);
        }
        
        toast({
          title: "현재 위치 설정 완료",
          description: "현재 위치가 배송지로 설정되었습니다.",
        });
      },
      (error) => {
        toast({
          title: "위치 정보 오류",
          description: "현재 위치를 가져올 수 없습니다. 수동으로 주소를 입력해주세요.",
          variant: "destructive",
        });
      }
    );
  };

  const onSubmit = (data: RequestFormData) => {
    if (!user) {
      toast({
        title: "로그인 필요",
        description: "나눔 요청을 위해 로그인이 필요합니다.",
        variant: "destructive",
      });
      return;
    }

    if (transportOption === "delivery" && !data.requesterLocation) {
      toast({
        title: "배송지 정보 필요",
        description: "배송 요청 시 배송지 정보가 필요합니다.",
        variant: "destructive",
      });
      return;
    }

    // Validate requested quantity
    const availableQuantity = parseFloat(material.volume);
    if (data.requestedQuantity > availableQuantity) {
      toast({
        title: "수량 초과",
        description: `요청 수량이 보유 수량을 초과합니다. (보유: ${availableQuantity}개)`,
        variant: "destructive",
      });
      return;
    }

    requestMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto z-[9999] material-request-modal">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            자재 나눔 요청
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 등록한 자재 정보 */}
          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">등록된 자재 정보</h3>
            
            <div className="flex gap-4">
              {/* 자재 이미지 */}
              <div className="flex-shrink-0">
                {material.imageUrl ? (
                  <img 
                    src={material.imageUrl} 
                    alt={material.materialName || material.title}
                    className="w-24 h-24 object-cover rounded-lg border-2 border-blue-200 dark:border-blue-700"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gray-200 dark:bg-gray-600 rounded-lg flex items-center justify-center border-2 border-blue-200 dark:border-blue-700">
                    <Package className="w-10 h-10 text-gray-400" />
                  </div>
                )}
              </div>

              {/* 자재 상세정보 */}
              <div className="flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">자재종류:</span>
                      <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded text-xs font-medium">
                        {material.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">품명:</span>
                      <span className="text-gray-800 dark:text-gray-200">{material.materialName || material.title || '품명 미상'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">규격:</span>
                      <span className="text-gray-800 dark:text-gray-200">{material.specifications || '규격 미상'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">수량:</span>
                      <span className="text-gray-800 dark:text-gray-200">{material.quantity || material.volume || '1'}개</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">예상무게:</span>
                      <span className="text-gray-800 dark:text-gray-200">{material.estimatedWeight || '미상'}kg</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">자재상태:</span>
                      <span className="text-gray-800 dark:text-gray-200">{getConditionLabel(material.condition)}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">현장위치:</span>
                      <span className="text-gray-800 dark:text-gray-200 text-xs">{material.location.address}</span>
                    </div>
                  </div>
                </div>
                
                {/* 추가설명 */}
                {material.description && (
                  <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-700">
                    <div className="flex items-start gap-2">
                      <span className="font-medium text-blue-800 dark:text-blue-200 min-w-20">추가설명:</span>
                      <div className="bg-white dark:bg-gray-800 p-2 rounded text-xs text-gray-700 dark:text-gray-300 flex-1">
                        {material.description}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              
              {/* Request Quantity */}
              <FormField
                control={form.control}
                name="requestedQuantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">요청 수량</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max={parseFloat(material.volume)}
                          placeholder="요청할 수량을 입력하세요"
                          {...field}
                          className="flex-1"
                        />
                        <span className="text-sm text-gray-500">개</span>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Transport Option */}
              <FormField
                control={form.control}
                name="transportOption"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">수령 방법</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-3">
                        {/* 직접 수령 옵션 */}
                        <div 
                          className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                            field.value === "self" 
                              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                              : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                          }`}
                          onClick={() => field.onChange("self")}
                        >
                          <div className="flex items-center gap-3">
                            <User className="w-5 h-5 text-blue-600" />
                            <div>
                              <h4 className="font-medium">직접 수령</h4>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                등록자 위치에서 직접 수령
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 화물 요청 옵션 */}
                        <div 
                          className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                            field.value === "delivery" 
                              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                              : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                          }`}
                          onClick={() => field.onChange("delivery")}
                        >
                          <div className="flex items-center gap-3">
                            <Truck className="w-5 h-5 text-green-600" />
                            <div>
                              <h4 className="font-medium">화물 요청</h4>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                배송 서비스 이용
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Delivery Information (only if delivery selected) */}
              {transportOption === "delivery" && (
                <div className="space-y-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                    <Truck className="w-5 h-5" />
                    <h4 className="font-semibold">화물 배송 정보</h4>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="requesterLocation.address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">배송지 주소</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input
                              placeholder="배송받을 주소를 입력하세요"
                              {...field}
                              className="flex-1"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={getCurrentLocation}
                              className="shrink-0"
                            >
                              <MapPin className="w-4 h-4 mr-1" />
                              현재위치
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* 배송비 정보 */}
                  <div className="bg-white dark:bg-gray-800 p-3 rounded border">
                    <div className="text-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 dark:text-gray-400">배송 구간</span>
                        <span className="font-medium">{material.location.address} → 배송지</span>
                      </div>
                      {estimatedCost ? (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600 dark:text-gray-400">예상 배송비</span>
                          <span className="font-semibold text-green-600 dark:text-green-400">
                            {estimatedCost.toLocaleString()}원
                          </span>
                        </div>
                      ) : (
                        <div className="text-center text-gray-500 dark:text-gray-400 py-2">
                          배송지 입력 후 배송비가 자동 계산됩니다
                        </div>
                      )}
                      <div className="text-xs text-gray-500 dark:text-gray-400 pt-1 border-t">
                        * 배송비는 거리와 자재 특성에 따라 결정됩니다
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Contact Info */}
              <FormField
                control={form.control}
                name="contactInfo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">연락처</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <Input
                          placeholder="연락 가능한 전화번호나 이메일을 입력하세요"
                          {...field}
                          className="flex-1"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Preferred Pickup Date */}
              <FormField
                control={form.control}
                name="preferredPickupDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">희망 {transportOption === "delivery" ? "배송" : "수령"} 날짜</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <Input
                          type="date"
                          {...field}
                          className="flex-1"
                          min={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Message */}
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">요청 메시지 (선택사항)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="자재 제공자에게 전달하고 싶은 메시지가 있으면 작성해주세요"
                        {...field}
                        rows={3}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="flex-1"
                >
                  취소
                </Button>
                <Button
                  type="submit"
                  disabled={requestMutation.isPending}
                  className="flex-1 font-semibold"
                >
                  {requestMutation.isPending ? "요청 중..." : "나눔 요청하기"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}