export interface CarbonCalculation {
  carbonSavings: number; // kg CO²
  points: number;
}

export function calculateCarbonSavings(
  category: string,
  weight: number,
  condition: string
): CarbonCalculation {
  // Carbon emission factors per kg of material (in kg CO²/kg)
  const emissionFactors: Record<string, number> = {
    "토목자재": 1.5, // kg CO2 per kg - concrete, aggregates, soil materials
    "건축자재": 2.1, // kg CO2 per kg - steel, timber, masonry materials
    "인테리어자재": 0.8, // kg CO2 per kg - tiles, flooring, paints
    "조경자재": 0.4, // kg CO2 per kg - soil, plants, decorative stones
    "기타": 0.5, // Average emission factor
  };

  // Condition multipliers
  const conditionMultipliers: Record<string, number> = {
    "new": 1.0,
    "used": 0.8,
    "repair_needed": 0.6,
  };

  const baseFactor = emissionFactors[category] || emissionFactors["기타"];
  const conditionMultiplier = conditionMultipliers[condition] || 0.8;
  
  const carbonSavings = weight * baseFactor * conditionMultiplier;
  
  // Points calculation: 1 point per kg of CO² saved, with bonus for certain materials
  const pointsMultiplier = category === "건축자재" ? 1.5 : category === "토목자재" ? 1.2 : 1.0;
  const points = Math.round(carbonSavings * pointsMultiplier);

  return {
    carbonSavings: Math.round(carbonSavings * 100) / 100,
    points: Math.max(points, 10), // Minimum 10 points
  };
}

export function calculateTransportCost(distance: number, vehicleType: string): number {
  // Base rates per km
  const rates: Record<string, number> = {
    "small": 3000, // 소형 (1톤 이하)
    "medium": 5000, // 중형 (1-3톤)
    "large": 8000, // 대형 (3톤 이상)
  };

  const baseRate = rates[vehicleType] || rates["small"];
  
  // Distance-based pricing with discounts for longer distances
  if (distance <= 5) {
    return baseRate;
  } else if (distance <= 20) {
    return baseRate + (distance - 5) * 1000;
  } else {
    return baseRate + 15000 + (distance - 20) * 800;
  }
}

export function getRecommendedVehicleType(weight: number, volume: number): string {
  if (weight <= 1000 && volume <= 2) {
    return "small";
  } else if (weight <= 3000 && volume <= 8) {
    return "medium";
  } else {
    return "large";
  }
}
