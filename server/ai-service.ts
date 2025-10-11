import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AIAnalysisResult {
  materialType: string;
  conditionScore: number; // 1-10 scale
  recyclingPotential: number; // 1-10 scale
  estimatedQuantity: number; // 예상 수량 (개)
  estimatedWeight: number; // 예상 무게 (kg)
  recommendations: string[];
  environmentalImpact: {
    carbonSavings: number;
    wasteReduction: number;
  };
  suggestedUses: string[];
  analysisDate: string;
}

export async function analyzeMaterialImage(imageBase64: string): Promise<AIAnalysisResult> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `당신은 건설 폐자재 재활용 전문가입니다. 이미지를 분석하여 다음 정보를 JSON 형식으로 제공해주세요:
          
          1. materialType: 자재 유형 (목재, 철재, 석재, 벽돌/블록, 타일, 보온재, 기타 중 하나)
          2. conditionScore: 상태 점수 (1-10, 10이 최상)
          3. recyclingPotential: 재활용 가능성 (1-10, 10이 최상)
          4. estimatedQuantity: 예상 수량 (개 단위로 숫자만)
          5. estimatedWeight: 예상 무게 (kg 단위로 숫자만)
          6. recommendations: 구체적인 재활용 방법 배열 (최대 5개)
          7. environmentalImpact: { carbonSavings: 예상 탄소 절감량(kg), wasteReduction: 폐기물 감소량(kg) }
          8. suggestedUses: 추천 활용 방법 배열 (최대 3개)
          
          이미지를 보고 자재의 개수와 대략적인 무게를 추정해주세요.
          모든 텍스트는 한국어로 작성하고, 건설업계 전문 용어를 사용해주세요.`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "이 건설 폐자재 이미지를 분석하여 재활용 가능성과 추천 방법을 제시해주세요.",
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");

    return {
      materialType: result.materialType || "기타",
      conditionScore: Math.max(1, Math.min(10, result.conditionScore || 5)),
      recyclingPotential: Math.max(1, Math.min(10, result.recyclingPotential || 5)),
      estimatedQuantity: result.estimatedQuantity || 0,
      estimatedWeight: result.estimatedWeight || 0,
      recommendations: result.recommendations || ["전문가 상담 필요"],
      environmentalImpact: {
        carbonSavings: result.environmentalImpact?.carbonSavings || 0,
        wasteReduction: result.environmentalImpact?.wasteReduction || 0,
      },
      suggestedUses: result.suggestedUses || ["재검토 필요"],
      analysisDate: new Date().toISOString(),
    };
  } catch (error) {
    console.error("AI 분석 오류:", error);
    throw new Error("AI 분석 중 오류가 발생했습니다");
  }
}

export interface RecyclingRecommendation {
  id: string;
  method: string;
  description: string;
  difficulty: "쉬움" | "보통" | "어려움";
  costEfficiency: number; // 1-10 scale
  environmentalBenefit: number; // 1-10 scale
  estimatedTime: string;
  requiredTools: string[];
  stepByStep: string[];
  potentialValue: {
    materials: string[];
    estimatedCost: number;
  };
}

export async function generateRecyclingRecommendations(
  materialType: string,
  condition: string,
  weight: number,
  volume: number
): Promise<RecyclingRecommendation[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `당신은 건설 폐자재 재활용 전문 컨설턴트입니다. 주어진 자재 정보를 바탕으로 구체적이고 실용적인 재활용 방법을 제안해주세요.
          
          응답은 JSON 형식으로 다음 구조의 배열을 제공해주세요:
          {
            "recommendations": [
              {
                "id": "고유 식별자",
                "method": "재활용 방법 제목",
                "description": "방법에 대한 간단한 설명",
                "difficulty": "쉬움|보통|어려움",
                "costEfficiency": 1-10 숫자,
                "environmentalBenefit": 1-10 숫자,
                "estimatedTime": "예상 소요 시간",
                "requiredTools": ["필요한 도구들"],
                "stepByStep": ["단계별 과정"],
                "potentialValue": {
                  "materials": ["만들 수 있는 제품들"],
                  "estimatedCost": 예상 비용 숫자
                }
              }
            ]
          }
          
          최대 3개의 실용적인 추천을 제공하고, 모든 텍스트는 한국어로 작성해주세요.`,
        },
        {
          role: "user",
          content: `자재 유형: ${materialType}
상태: ${condition}
무게: ${weight}kg
부피: ${volume}m³

이 폐자재에 대한 구체적인 재활용 방법을 제안해주세요.`,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"recommendations": []}');
    return result.recommendations || [
      {
        id: "default-1",
        method: "전문가 상담",
        description: "재활용 전문가와 상담하여 최적의 방법을 찾습니다.",
        difficulty: "쉬움" as const,
        costEfficiency: 5,
        environmentalBenefit: 5,
        estimatedTime: "1-2시간",
        requiredTools: ["없음"],
        stepByStep: ["전문가 연락", "현장 방문", "재활용 방안 수립"],
        potentialValue: {
          materials: ["재활용 제품"],
          estimatedCost: 0
        }
      }
    ];
  } catch (error) {
    console.error("추천 생성 오류:", error);
    return [{
      id: "error-1",
      method: "오류 발생",
      description: "재활용 방법 분석 중 오류가 발생했습니다.",
      difficulty: "보통" as const,
      costEfficiency: 1,
      environmentalBenefit: 1,
      estimatedTime: "알 수 없음",
      requiredTools: ["재분석 필요"],
      stepByStep: ["오류 해결", "재분석 요청"],
      potentialValue: {
        materials: ["알 수 없음"],
        estimatedCost: 0
      }
    }];
  }
}

export async function generateCustomRecyclingPlan(
  materials: Array<{
    type: string;
    condition: string;
    weight: number;
    volume: number;
  }>
): Promise<{
  overallPlan: string;
  combinedMethods: RecyclingRecommendation[];
  totalEnvironmentalImpact: {
    carbonSavings: number;
    wasteReduction: number;
    energySavings: number;
  };
  economicBenefit: {
    totalSavings: number;
    potentialRevenue: number;
  };
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `당신은 건설 폐자재 재활용 전문 컨설턴트입니다. 여러 폐자재를 종합적으로 분석하여 통합 재활용 계획을 수립해주세요.
          
          응답은 JSON 형식으로 다음 구조를 제공해주세요:
          {
            "overallPlan": "전체적인 재활용 계획 설명",
            "combinedMethods": [재활용 방법 배열],
            "totalEnvironmentalImpact": {
              "carbonSavings": 총 탄소 절감량(kg),
              "wasteReduction": 총 폐기물 감소량(kg),
              "energySavings": 에너지 절약량(kWh)
            },
            "economicBenefit": {
              "totalSavings": 총 절약 비용(원),
              "potentialRevenue": 잠재 수익(원)
            }
          }`,
        },
        {
          role: "user",
          content: `폐자재 목록:
${materials.map((m, i) => `${i + 1}. 유형: ${m.type}, 상태: ${m.condition}, 무게: ${m.weight}kg, 부피: ${m.volume}m³`).join('\n')}

이 폐자재들에 대한 종합적인 재활용 계획을 수립해주세요.`,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return {
      overallPlan: result.overallPlan || "종합 재활용 계획 수립이 필요합니다.",
      combinedMethods: result.combinedMethods || [],
      totalEnvironmentalImpact: {
        carbonSavings: result.totalEnvironmentalImpact?.carbonSavings || 0,
        wasteReduction: result.totalEnvironmentalImpact?.wasteReduction || 0,
        energySavings: result.totalEnvironmentalImpact?.energySavings || 0,
      },
      economicBenefit: {
        totalSavings: result.economicBenefit?.totalSavings || 0,
        potentialRevenue: result.economicBenefit?.potentialRevenue || 0,
      }
    };
  } catch (error) {
    console.error("종합 계획 생성 오류:", error);
    return {
      overallPlan: "계획 수립 중 오류가 발생했습니다.",
      combinedMethods: [],
      totalEnvironmentalImpact: {
        carbonSavings: 0,
        wasteReduction: 0,
        energySavings: 0,
      },
      economicBenefit: {
        totalSavings: 0,
        potentialRevenue: 0,
      }
    };
  }
}