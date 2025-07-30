import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import {
  Lightbulb,
  Clock,
  TrendingUp,
  Leaf,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Wrench,
  ListCheck,
  Recycle,
  PieChart
} from "lucide-react";

interface RecyclingRecommendation {
  id: string;
  method: string;
  description: string;
  difficulty: "쉬움" | "보통" | "어려움";
  costEfficiency: number;
  environmentalBenefit: number;
  estimatedTime: string;
  requiredTools: string[];
  stepByStep: string[];
  potentialValue: {
    materials: string[];
    estimatedCost: number;
  };
}

interface RecyclingRecommendationsProps {
  materialType: string;
  condition: string;
  weight: number;
  volume: number;
  onSelectRecommendation?: (recommendation: RecyclingRecommendation) => void;
}

export function RecyclingRecommendations({
  materialType,
  condition,
  weight,
  volume,
  onSelectRecommendation
}: RecyclingRecommendationsProps) {
  const [selectedRecommendation, setSelectedRecommendation] = useState<string | null>(null);

  const { data: recommendations, isLoading, error } = useQuery({
    queryKey: ["/api/recycling/detailed-recommendations", materialType, condition, weight, volume],
    queryFn: () => apiRequest("POST", "/api/recycling/detailed-recommendations", {
      materialType,
      condition,
      weight,
      volume
    }),
    enabled: !!(materialType && condition && weight && volume),
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Recycle className="w-5 h-5 text-green-600" />
            AI 재활용 추천 분석 중...
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !recommendations?.success) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 text-red-600 mb-2">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">분석 오류</span>
          </div>
          <p className="text-sm text-slate-600">
            재활용 추천을 생성하는 중 오류가 발생했습니다. 다시 시도해주세요.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "쉬움": return "bg-green-100 text-green-800";
      case "보통": return "bg-yellow-100 text-yellow-800";
      case "어려움": return "bg-red-100 text-red-800";
      default: return "bg-slate-100 text-slate-800";
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ko-KR', {
      style: 'currency',
      currency: 'KRW',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-green-600" />
            AI 재활용 추천
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-sm text-slate-600">자재 유형</div>
              <div className="font-semibold">{materialType}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-slate-600">상태</div>
              <div className="font-semibold">{condition}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-slate-600">무게</div>
              <div className="font-semibold">{weight}kg</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-slate-600">부피</div>
              <div className="font-semibold">{volume}m³</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        {recommendations.recommendations.map((recommendation: RecyclingRecommendation) => (
          <Card 
            key={recommendation.id}
            className={`transition-all duration-200 ${
              selectedRecommendation === recommendation.id 
                ? "ring-2 ring-green-200 border-green-300" 
                : "hover:shadow-md"
            }`}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg mb-2">{recommendation.method}</CardTitle>
                  <p className="text-sm text-slate-600">{recommendation.description}</p>
                </div>
                <Badge className={getDifficultyColor(recommendation.difficulty)}>
                  {recommendation.difficulty}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Metrics */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium">비용 효율성</span>
                  </div>
                  <Progress value={recommendation.costEfficiency * 10} className="h-2" />
                  <span className="text-xs text-slate-500">{recommendation.costEfficiency}/10</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Leaf className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium">환경 효과</span>
                  </div>
                  <Progress value={recommendation.environmentalBenefit * 10} className="h-2" />
                  <span className="text-xs text-slate-500">{recommendation.environmentalBenefit}/10</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium">예상 시간</span>
                  </div>
                  <span className="text-sm font-semibold">{recommendation.estimatedTime}</span>
                </div>
              </div>

              <Separator />

              {/* Required Tools */}
              {recommendation.requiredTools.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Wrench className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium">필요 도구</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {recommendation.requiredTools.map((tool, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tool}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Step by Step */}
              {recommendation.stepByStep.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <ListCheck className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium">단계별 과정</span>
                  </div>
                  <div className="space-y-1">
                    {recommendation.stepByStep.map((step, index) => (
                      <div key={index} className="flex items-start gap-2 text-sm">
                        <span className="flex-shrink-0 w-5 h-5 bg-green-100 text-green-800 rounded-full flex items-center justify-center text-xs font-medium">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Potential Value */}
              {recommendation.potentialValue && (
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium">예상 가치</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-xs text-slate-600">생산 가능 제품</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {recommendation.potentialValue.materials.map((material, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {material}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-slate-600">예상 절약 비용</span>
                      <div className="text-lg font-semibold text-green-600">
                        {formatCurrency(recommendation.potentialValue.estimatedCost)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant={selectedRecommendation === recommendation.id ? "default" : "outline"}
                  onClick={() => {
                    setSelectedRecommendation(
                      selectedRecommendation === recommendation.id ? null : recommendation.id
                    );
                    onSelectRecommendation?.(recommendation);
                  }}
                  className="flex-1"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {selectedRecommendation === recommendation.id ? "선택됨" : "이 방법 선택"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}