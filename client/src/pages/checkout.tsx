import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MapPin, Truck, Clock, CreditCard, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useToast } from "@/hooks/use-toast";
import { calculateTransportCost, getRecommendedVehicleType } from "@/lib/carbon-calculator";
import type { TransportRequest, Material } from "@shared/schema";

const CheckoutForm = ({ transportRequest }: { transportRequest: TransportRequest & { material: Material } }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  const paymentMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/create-payment", {
        amount: transportRequest.cost,
        transportId: transportRequest.id,
      });
      return response.json();
    },
    onSuccess: (data) => {
      // 실제 토스페이먼츠에서는 결제창으로 리디렉션
      // 여기서는 모의 결제 완료 처리
      handleMockPayment(data);
    },
    onError: (error: any) => {
      toast({
        title: "결제 준비 실패",
        description: error.message || "결제 시스템을 초기화할 수 없습니다.",
        variant: "destructive",
      });
      setIsProcessing(false);
    },
  });

  const handleMockPayment = async (paymentData: any) => {
    try {
      // 모의 결제 승인 처리
      await apiRequest("POST", "/api/confirm-payment", {
        paymentKey: paymentData.paymentKey,
        orderId: paymentData.orderId,
        amount: paymentData.amount,
      });

      toast({
        title: "결제 완료",
        description: "운반 서비스 결제가 완료되었습니다!",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/user/transports"] });
      
      // 대시보드로 리디렉션
      setTimeout(() => {
        window.location.href = "/dashboard?payment=success";
      }, 1500);
      
    } catch (error: any) {
      toast({
        title: "결제 승인 실패",
        description: error.message || "결제 승인 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    paymentMutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 토스페이먼츠 결제 방법 선택 */}
      <div className="space-y-4">
        <h4 className="font-medium text-slate-800">결제 방법 선택</h4>
        
        <div className="grid grid-cols-1 gap-3">
          <div className="border border-slate-200 rounded-lg p-4 hover:border-primary cursor-pointer transition-colors">
            <div className="flex items-center space-x-3">
              <div className="w-5 h-5 border-2 border-primary rounded-full flex items-center justify-center">
                <div className="w-2.5 h-2.5 bg-primary rounded-full"></div>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-slate-600" />
                <span className="font-medium">신용/체크카드</span>
              </div>
            </div>
            <div className="mt-2 ml-8 text-sm text-slate-600">
              모든 카드사 결제 가능 (무이자 할부 지원)
            </div>
          </div>
          
          <div className="border border-slate-200 rounded-lg p-4 hover:border-primary cursor-pointer transition-colors opacity-50">
            <div className="flex items-center space-x-3">
              <div className="w-5 h-5 border-2 border-slate-300 rounded-full"></div>
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 bg-yellow-400 rounded"></div>
                <span className="font-medium text-slate-500">카카오페이</span>
              </div>
            </div>
            <div className="mt-2 ml-8 text-sm text-slate-500">
              간편 결제 (준비 중)
            </div>
          </div>
          
          <div className="border border-slate-200 rounded-lg p-4 hover:border-primary cursor-pointer transition-colors opacity-50">
            <div className="flex items-center space-x-3">
              <div className="w-5 h-5 border-2 border-slate-300 rounded-full"></div>
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 bg-green-500 rounded"></div>
                <span className="font-medium text-slate-500">네이버페이</span>
              </div>
            </div>
            <div className="mt-2 ml-8 text-sm text-slate-500">
              간편 결제 (준비 중)
            </div>
          </div>
        </div>
      </div>

      <Button 
        type="submit" 
        className="w-full bg-primary text-white hover:bg-green-600"
        disabled={isProcessing}
      >
        {isProcessing ? (
          <>
            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
            결제 처리 중...
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4 mr-2" />
            {formatCurrency(Number(transportRequest.cost))} 결제하기
          </>
        )}
      </Button>
      
      <div className="text-xs text-slate-500 text-center">
        결제 시 <span className="text-primary font-medium">토스페이먼츠</span>의 안전한 결제 시스템을 이용합니다
      </div>
    </form>
  );
};

export default function Checkout() {
  const { transportId } = useParams<{ transportId: string }>();
  const { toast } = useToast();

  const { data: transportRequest, isLoading } = useQuery<TransportRequest & { material: Material }>({
    queryKey: ["/api/transport", transportId],
    enabled: !!transportId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="h-screen flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
        </div>
        <Footer />
      </div>
    );
  }

  if (!transportRequest) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="h-screen flex items-center justify-center">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center">
              <h2 className="text-xl font-semibold mb-2">운반 요청을 찾을 수 없습니다</h2>
              <p className="text-slate-600">요청이 만료되었거나 삭제되었습니다.</p>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  const getVehicleTypeText = (type: string) => {
    const types: Record<string, string> = {
      "small": "소형 (1톤 이하)",
      "medium": "중형 (1-3톤)",
      "large": "대형 (3톤 이상)",
    };
    return types[type] || type;
  };





  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-800 mb-4">운반 서비스 결제</h1>
            <p className="text-xl text-slate-600">안전하고 빠른 폐자재 운반 서비스</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Summary */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-6">주문 요약</h3>
                
                {/* Material Info */}
                <div className="space-y-4 mb-6">
                  <div>
                    <h4 className="font-medium text-slate-800 mb-2">자재 정보</h4>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium">{transportRequest.material.title}</span>
                        <Badge className="bg-primary text-white">
                          {transportRequest.material.category}
                        </Badge>
                      </div>
                      <div className="text-sm text-slate-600 grid grid-cols-2 gap-2">
                        <span>무게: {transportRequest.material.weight}kg</span>
                        <span>부피: {transportRequest.material.volume}m³</span>
                      </div>
                    </div>
                  </div>

                  {/* Transport Details */}
                  <div>
                    <h4 className="font-medium text-slate-800 mb-2">운반 상세</h4>
                    <div className="space-y-3">
                      <div className="flex items-start space-x-3">
                        <MapPin className="w-5 h-5 text-green-600 mt-0.5" />
                        <div>
                          <div className="text-sm font-medium">픽업 장소</div>
                          <div className="text-sm text-slate-600">{transportRequest.pickup.address}</div>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <MapPin className="w-5 h-5 text-red-600 mt-0.5" />
                        <div>
                          <div className="text-sm font-medium">배송 장소</div>
                          <div className="text-sm text-slate-600">{transportRequest.delivery.address}</div>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <Truck className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div>
                          <div className="text-sm font-medium">차량 종류</div>
                          <div className="text-sm text-slate-600">{getVehicleTypeText(transportRequest.vehicleType)}</div>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <Clock className="w-5 h-5 text-purple-600 mt-0.5" />
                        <div>
                          <div className="text-sm font-medium">거리</div>
                          <div className="text-sm text-slate-600">{transportRequest.distance}km</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator className="my-6" />

                {/* Pricing */}
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>기본 운반비</span>
                    <span>{formatCurrency(Math.round(Number(transportRequest.cost) * 0.8))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>거리별 할증</span>
                    <span>{formatCurrency(Math.round(Number(transportRequest.cost) * 0.15))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>서비스 수수료</span>
                    <span>{formatCurrency(Math.round(Number(transportRequest.cost) * 0.05))}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-semibold">
                    <span>총 결제 금액</span>
                    <span className="text-primary">{formatCurrency(Number(transportRequest.cost))}</span>
                  </div>
                </div>

                {/* Notice */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <h5 className="font-medium text-blue-800 mb-2">이용 안내</h5>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• 픽업 시간은 결제 완료 후 조율됩니다</li>
                    <li>• 운반 과정은 실시간으로 추적 가능합니다</li>
                    <li>• 자재 상태 확인 후 인수인계됩니다</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Payment Form */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-6">결제 정보</h3>
                
                <CheckoutForm transportRequest={transportRequest} />

                <div className="mt-6 text-center">
                  <div className="flex items-center justify-center space-x-4 text-sm text-slate-500">
                    <span>안전한 결제</span>
                    <div className="flex space-x-2">
                      <img src="https://js.stripe.com/v3/fingerprinted/img/visa-365725566f9578a9589553aa9296d178.svg" alt="Visa" className="h-4" />
                      <img src="https://js.stripe.com/v3/fingerprinted/img/mastercard-4d8844094130711885b5e41b28c9848f.svg" alt="Mastercard" className="h-4" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
