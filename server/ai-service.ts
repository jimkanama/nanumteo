import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AIAnalysisResult {
  materialType: string;
  conditionScore: number; // 1-10 scale
  recyclingPotential: number; // 1-10 scale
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
          
          1. materialType: 자재 유형 (목재, 철근/철골, 벽돌/블록, 타일/석재, 보온재, 기타 중 하나)
          2. conditionScore: 상태 점수 (1-10, 10이 최상)
          3. recyclingPotential: 재활용 가능성 (1-10, 10이 최상)
          4. recommendations: 구체적인 재활용 방법 배열 (최대 5개)
          5. environmentalImpact: { carbonSavings: 예상 탄소 절감량(kg), wasteReduction: 폐기물 감소량(kg) }
          6. suggestedUses: 추천 활용 방법 배열 (최대 3개)
          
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

export async function generateRecyclingRecommendations(
  materialType: string,
  condition: string,
  weight: number,
  volume: number
): Promise<string[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `당신은 건설 폐자재 재활용 전문 컨설턴트입니다. 주어진 자료 정보를 바탕으로 구체적이고 실용적인 재활용 방법을 제안해주세요.
          
          응답은 JSON 배열 형식으로 최대 5개의 추천사항을 제공하고, 각 항목은 한국어로 작성해주세요.
          건설업계에서 실제로 활용 가능한 방법들을 우선적으로 제안해주세요.`,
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
      max_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"recommendations": []}');
    return result.recommendations || ["전문가 상담을 통한 재활용 방안 검토"];
  } catch (error) {
    console.error("추천 생성 오류:", error);
    return ["재활용 방법 분석 중 오류 발생"];
  }
}