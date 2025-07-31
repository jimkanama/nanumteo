import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Lightbulb, Recycle, Leaf, Star, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AIAnalysisProps {
  imageFile?: File;
  materialType?: string;
  condition?: string;
  weight?: number;
  volume?: number;
  onAnalysisComplete?: (analysis: any) => void;
}

interface AIAnalysisResult {
  materialType: string;
  conditionScore: number;
  recyclingPotential: number;
  recommendations: string[];
  environmentalImpact: {
    carbonSavings: number;
    wasteReduction: number;
  };
  suggestedUses: string[];
  analysisDate: string;
}

export function AIAnalysis({ 
  imageFile, 
  materialType, 
  condition, 
  weight, 
  volume, 
  onAnalysisComplete 
}: AIAnalysisProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGettingRecommendations, setIsGettingRecommendations] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const { toast } = useToast();

  const analyzeImage = async () => {
    if (!imageFile) {
      toast({
        title: "이미지 필요",
        description: "분석할 이미지를 먼저 업로드해주세요.",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string)?.split(',')[1];
        
        if (!base64) {
          throw new Error("이미지 변환 실패");
        }

        try {
          const result = await apiRequest("POST", "/api/materials/analyze", {
            imageBase64: base64,
            materialType,
            condition,
            weight,
            volume,
          });

          setAnalysis(result);
          onAnalysisComplete?.(result);
          
          toast({
            title: "AI 분석 완료",
            description: "폐자재 분석이 성공적으로 완료되었습니다.",
          });
        } catch (error: any) {
          console.error("AI 분석 오류:", error);
          toast({
            title: "분석 실패",
            description: error.message || "AI 분석 중 오류가 발생했습니다.",
            variant: "destructive",
          });
        }
      };
      reader.readAsDataURL(imageFile);
    } catch (error: any) {
      toast({
        title: "분석 실패",
        description: error.message || "이미지 처리 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRecommendations = async () => {
    if (!materialType || !condition) {
      toast({
        title: "정보 부족",
        description: "자재 유형과 상태 정보가 필요합니다.",
        variant: "destructive",
      });
      return;
    }

    setIsGettingRecommendations(true);
    try {
      const result = await apiRequest("POST", "/api/materials/recommendations", {
        materialType,
        condition,
        weight: weight || 0,
        volume: volume || 0,
      });

      setAnalysis(prev => prev ? {
        ...prev,
        recommendations: result.recommendations
      } : {
        materialType: materialType || "기타",
        conditionScore: condition === "new" ? 9 : condition === "used" ? 6 : 3,
        recyclingPotential: 7,
        recommendations: result.recommendations,
        environmentalImpact: {
          carbonSavings: (weight || 0) * 0.5,
          wasteReduction: weight || 0
        },
        suggestedUses: ["전문가 상담 필요"],
        analysisDate: new Date().toISOString()
      });

      toast({
        title: "추천 완료",
        description: "재활용 방법이 성공적으로 생성되었습니다.",
      });
    } catch (error: any) {
      toast({
        title: "추천 실패",
        description: error.message || "추천 생성 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsGettingRecommendations(false);
    }
  };

  const getConditionColor = (score: number) => {
    if (score >= 8) return "bg-green-100 text-green-800 border-green-200";
    if (score >= 6) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    if (score >= 4) return "bg-orange-100 text-orange-800 border-orange-200";
    return "bg-red-100 text-red-800 border-red-200";
  };

  const getPotentialColor = (score: number) => {
    if (score >= 8) return "bg-blue-100 text-blue-800 border-blue-200";
    if (score >= 6) return "bg-indigo-100 text-indigo-800 border-indigo-200";
    if (score >= 4) return "bg-purple-100 text-purple-800 border-purple-200";
    return "bg-gray-100 text-gray-800 border-gray-200";
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            AI 기반 폐자재 분석
          </CardTitle>
          <CardDescription>
            인공지능을 활용하여 폐자재의 재활용 가능성과 최적의 활용 방법을 분석합니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={analyzeImage} 
              disabled={!imageFile || isAnalyzing}
              className="flex-1"
            >
              <Brain className="mr-2 h-4 w-4" />
              {isAnalyzing ? "분석 중..." : "이미지 AI 분석"}
            </Button>
            <Button 
              variant="outline" 
              onClick={getRecommendations}
              disabled={!materialType || !condition || isAnalyzing || isGettingRecommendations}
              className="flex-1"
            >
              <Lightbulb className="mr-2 h-4 w-4" />
              {isGettingRecommendations ? "추천 중..." : "재활용 추천"}
            </Button>
          </div>

          {analysis && (
            <div className="space-y-4 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">상태 점수</span>
                    <Star className="h-4 w-4 text-yellow-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getConditionColor(Number(analysis.conditionScore || 0))}>
                      {Number(analysis.conditionScore || 0)}/10
                    </Badge>
                    <span className="text-sm text-gray-600">
                      {Number(analysis.conditionScore || 0) >= 8 ? "우수" : 
                       Number(analysis.conditionScore || 0) >= 6 ? "양호" : 
                       Number(analysis.conditionScore || 0) >= 4 ? "보통" : "수리 필요"}
                    </span>
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">재활용 가능성</span>
                    <Recycle className="h-4 w-4 text-green-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getPotentialColor(Number(analysis.recyclingPotential || 0))}>
                      {Number(analysis.recyclingPotential || 0)}/10
                    </Badge>
                    <span className="text-sm text-gray-600">
                      {Number(analysis.recyclingPotential || 0) >= 8 ? "매우 높음" : 
                       Number(analysis.recyclingPotential || 0) >= 6 ? "높음" : 
                       Number(analysis.recyclingPotential || 0) >= 4 ? "보통" : "낮음"}
                    </span>
                  </div>
                </Card>
              </div>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Leaf className="h-4 w-4 text-green-600" />
                  <span className="font-medium">환경 효과</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">탄소 절감</span>
                    <div className="font-semibold text-green-600">
                      {analysis.environmentalImpact && typeof analysis.environmentalImpact.carbonSavings === 'number' 
                        ? analysis.environmentalImpact.carbonSavings.toFixed(1) 
                        : Number(analysis.environmentalImpact?.carbonSavings || 0).toFixed(1)
                      } kg CO₂
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">폐기물 감소</span>
                    <div className="font-semibold text-blue-600">
                      {analysis.environmentalImpact && typeof analysis.environmentalImpact.wasteReduction === 'number' 
                        ? analysis.environmentalImpact.wasteReduction.toFixed(1) 
                        : Number(analysis.environmentalImpact?.wasteReduction || 0).toFixed(1)
                      } kg
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="h-4 w-4 text-yellow-600" />
                  <span className="font-medium">재활용 방법 추천</span>
                </div>
                <div className="space-y-2">
                  {(analysis.recommendations || []).map((rec, index) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-blue-50 rounded-lg">
                      <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-blue-800">{rec}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Recycle className="h-4 w-4 text-purple-600" />
                  <span className="font-medium">추천 활용 방법</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(analysis.suggestedUses || []).map((use, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {use}
                    </Badge>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}