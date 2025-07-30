import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RecyclingRecommendations } from "@/components/recycling-recommendations";
import { apiRequest } from "@/lib/queryClient";
import { 
  Recycle, 
  TrendingUp, 
  Leaf, 
  DollarSign, 
  Users, 
  BarChart3,
  PlusCircle,
  Target,
  Lightbulb
} from "lucide-react";

interface Material {
  id?: string;
  type: string;
  condition: string;
  weight: number;
  volume: number;
}

interface CustomPlan {
  overallPlan: string;
  combinedMethods: any[];
  totalEnvironmentalImpact: {
    carbonSavings: number;
    wasteReduction: number;
    energySavings: number;
  };
  economicBenefit: {
    totalSavings: number;
    potentialRevenue: number;
  };
}

export default function RecyclingGuide() {
  const [activeTab, setActiveTab] = useState("single");
  const [singleMaterial, setSingleMaterial] = useState<Material>({
    type: "",
    condition: "",
    weight: 0,
    volume: 0,
  });
  const [multipleMaterials, setMultipleMaterials] = useState<Material[]>([]);
  const [showRecommendations, setShowRecommendations] = useState(false);

  const customPlanMutation = useMutation({
    mutationFn: (materials: Material[]) => 
      apiRequest("POST", "/api/recycling/custom-plan", { materials }),
    onSuccess: (data) => {
      console.log("Custom plan generated:", data);
    }
  });

  const addMaterial = () => {
    setMultipleMaterials([
      ...multipleMaterials,
      { type: "", condition: "", weight: 0, volume: 0 }
    ]);
  };

  const updateMaterial = (index: number, field: keyof Material, value: any) => {
    const updated = [...multipleMaterials];
    updated[index] = { ...updated[index], [field]: value };
    setMultipleMaterials(updated);
  };

  const removeMaterial = (index: number) => {
    setMultipleMaterials(multipleMaterials.filter((_, i) => i !== index));
  };

  const generateCustomPlan = () => {
    if (multipleMaterials.length === 0) return;
    customPlanMutation.mutate(multipleMaterials);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ko-KR', {
      style: 'currency',
      currency: 'KRW',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-green-600 to-green-800 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Recycle className="w-8 h-8" />
            <h1 className="text-4xl font-bold">AI 재활용 가이드</h1>
          </div>
          <p className="text-xl text-green-100 mb-8">
            인공지능 기반 맞춤형 폐자재 재활용 추천 서비스
          </p>
          <div className="grid grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">98%</div>
              <div className="text-green-100">추천 정확도</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">5분</div>
              <div className="text-green-100">분석 시간</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">127</div>
              <div className="text-green-100">재활용 방법</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="single" className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              단일 자재 분석
            </TabsTrigger>
            <TabsTrigger value="multiple" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              종합 재활용 계획
            </TabsTrigger>
          </TabsList>

          {/* Single Material Analysis */}
          <TabsContent value="single" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-green-600" />
                  자재 정보 입력
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="materialType">자재 유형</Label>
                    <Select 
                      value={singleMaterial.type} 
                      onValueChange={(value) => setSingleMaterial({...singleMaterial, type: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="자재 유형 선택" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="목재">목재</SelectItem>
                        <SelectItem value="철근/철골">철근/철골</SelectItem>
                        <SelectItem value="벽돌/블록">벽돌/블록</SelectItem>
                        <SelectItem value="타일/석재">타일/석재</SelectItem>
                        <SelectItem value="보온재">보온재</SelectItem>
                        <SelectItem value="기타">기타</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="condition">자재 상태</Label>
                    <Select 
                      value={singleMaterial.condition} 
                      onValueChange={(value) => setSingleMaterial({...singleMaterial, condition: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="상태 선택" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="새 제품">새 제품</SelectItem>
                        <SelectItem value="사용감 있음">사용감 있음</SelectItem>
                        <SelectItem value="폐자재">폐자재</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="weight">무게 (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      placeholder="예: 100"
                      value={singleMaterial.weight || ""}
                      onChange={(e) => setSingleMaterial({...singleMaterial, weight: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="volume">부피 (m³)</Label>
                    <Input
                      id="volume"
                      type="number"
                      step="0.1"
                      placeholder="예: 2.5"
                      value={singleMaterial.volume || ""}
                      onChange={(e) => setSingleMaterial({...singleMaterial, volume: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                </div>
                <Button
                  onClick={() => setShowRecommendations(true)}
                  disabled={!singleMaterial.type || !singleMaterial.condition || !singleMaterial.weight || !singleMaterial.volume}
                  className="w-full"
                >
                  <Recycle className="w-4 h-4 mr-2" />
                  AI 재활용 추천 받기
                </Button>
              </CardContent>
            </Card>

            {showRecommendations && singleMaterial.type && (
              <RecyclingRecommendations
                materialType={singleMaterial.type}
                condition={singleMaterial.condition}
                weight={singleMaterial.weight}
                volume={singleMaterial.volume}
                onSelectRecommendation={(recommendation) => {
                  console.log("Selected recommendation:", recommendation);
                }}
              />
            )}
          </TabsContent>

          {/* Multiple Materials Analysis */}
          <TabsContent value="multiple" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-green-600" />
                    여러 자재 종합 분석
                  </CardTitle>
                  <Button onClick={addMaterial} variant="outline" size="sm">
                    <PlusCircle className="w-4 h-4 mr-2" />
                    자재 추가
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {multipleMaterials.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>분석할 자재를 추가해주세요</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {multipleMaterials.map((material, index) => (
                      <Card key={index} className="p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium">자재 #{index + 1}</h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMaterial(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            제거
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <Select 
                            value={material.type} 
                            onValueChange={(value) => updateMaterial(index, 'type', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="자재 유형" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="목재">목재</SelectItem>
                              <SelectItem value="철근/철골">철근/철골</SelectItem>
                              <SelectItem value="벽돌/블록">벽돌/블록</SelectItem>
                              <SelectItem value="타일/석재">타일/석재</SelectItem>
                              <SelectItem value="보온재">보온재</SelectItem>
                              <SelectItem value="기타">기타</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select 
                            value={material.condition} 
                            onValueChange={(value) => updateMaterial(index, 'condition', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="상태" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="새 제품">새 제품</SelectItem>
                              <SelectItem value="사용감 있음">사용감 있음</SelectItem>
                              <SelectItem value="폐자재">폐자재</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            type="number"
                            placeholder="무게 (kg)"
                            value={material.weight || ""}
                            onChange={(e) => updateMaterial(index, 'weight', parseFloat(e.target.value) || 0)}
                          />
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="부피 (m³)"
                            value={material.volume || ""}
                            onChange={(e) => updateMaterial(index, 'volume', parseFloat(e.target.value) || 0)}
                          />
                        </div>
                      </Card>
                    ))}
                    <Button
                      onClick={generateCustomPlan}
                      disabled={customPlanMutation.isPending || multipleMaterials.some(m => !m.type || !m.condition || !m.weight || !m.volume)}
                      className="w-full"
                    >
                      {customPlanMutation.isPending ? "분석 중..." : "종합 재활용 계획 생성"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Custom Plan Results */}
            {customPlanMutation.data && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    종합 재활용 계획
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h3 className="font-semibold mb-2">전체 계획</h3>
                    <p className="text-sm text-slate-700">{customPlanMutation.data.overallPlan}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Leaf className="w-5 h-5 text-green-600" />
                        <span className="font-medium">환경 효과</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div>탄소 절감: <span className="font-semibold">{formatNumber(customPlanMutation.data.totalEnvironmentalImpact.carbonSavings)}kg</span></div>
                        <div>폐기물 감소: <span className="font-semibold">{formatNumber(customPlanMutation.data.totalEnvironmentalImpact.wasteReduction)}kg</span></div>
                        <div>에너지 절약: <span className="font-semibold">{formatNumber(customPlanMutation.data.totalEnvironmentalImpact.energySavings)}kWh</span></div>
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="w-5 h-5 text-green-600" />
                        <span className="font-medium">경제적 효과</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div>총 절약: <span className="font-semibold text-green-600">{formatCurrency(customPlanMutation.data.economicBenefit.totalSavings)}</span></div>
                        <div>잠재 수익: <span className="font-semibold text-blue-600">{formatCurrency(customPlanMutation.data.economicBenefit.potentialRevenue)}</span></div>
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="w-5 h-5 text-green-600" />
                        <span className="font-medium">재활용 방법</span>
                      </div>
                      <div className="text-2xl font-bold text-green-600">
                        {customPlanMutation.data.combinedMethods.length}가지
                      </div>
                      <div className="text-sm text-slate-600">맞춤 추천 방법</div>
                    </Card>
                  </div>

                  {customPlanMutation.data.combinedMethods.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-4">추천 재활용 방법</h3>
                      <div className="grid gap-4">
                        {customPlanMutation.data.combinedMethods.map((method: any, index: number) => (
                          <Card key={index} className="p-4">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-medium">{method.method}</h4>
                              <Badge className="bg-green-100 text-green-800">{method.difficulty}</Badge>
                            </div>
                            <p className="text-sm text-slate-600 mb-2">{method.description}</p>
                            <div className="text-xs text-slate-500">
                              예상 시간: {method.estimatedTime} | 예상 비용: {formatCurrency(method.potentialValue?.estimatedCost || 0)}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}