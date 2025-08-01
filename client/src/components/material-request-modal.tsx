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
import { Truck, MapPin, Clock, Phone } from "lucide-react";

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
  };
}

export default function MaterialRequestModal({ isOpen, onClose, material }: MaterialRequestModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);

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
      return apiRequest("POST", "/api/material-requests", {
        materialId: material.id,
        providerId: material.userId,
        requesterId: user?.id,
        message: data.message,
        requestedQuantity: data.requestedQuantity,
        contactInfo: data.contactInfo,
        requesterLocation: data.requesterLocation,
        transportOption: data.transportOption,
        preferredPickupDate: data.preferredPickupDate,
      });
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
          {/* Material Info */}
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <h3 className="font-semibold text-lg mb-2">{material.title}</h3>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-300">
              <div>카테고리: {material.category}</div>
              <div>상태: {material.condition}</div>
              <div>보유 수량: {material.volume}개</div>
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {material.location.address}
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="self">직접 수령</SelectItem>
                          <SelectItem value="delivery">배송 요청</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Delivery Location (only if delivery selected) */}
              {transportOption === "delivery" && (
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
                      {estimatedCost && (
                        <div className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                          <Truck className="w-4 h-4" />
                          예상 배송비: {estimatedCost.toLocaleString()}원
                        </div>
                      )}
                    </FormItem>
                  )}
                />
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