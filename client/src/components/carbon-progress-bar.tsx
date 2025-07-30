import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Zap, Award, TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

interface CarbonProgressBarProps {
  currentPoints: number;
  currentLevel: string;
  className?: string;
  showDetails?: boolean;
  animate?: boolean;
}

export default function CarbonProgressBar({
  currentPoints,
  currentLevel,
  className,
  showDetails = true,
  animate = true,
}: CarbonProgressBarProps) {
  // Level system configuration
  const levels = [
    { name: "bronze", label: "브론즈", min: 0, max: 999, color: "bg-orange-500", textColor: "text-orange-600" },
    { name: "silver", label: "실버", min: 1000, max: 4999, color: "bg-gray-400", textColor: "text-gray-600" },
    { name: "gold", label: "골드", min: 5000, max: 19999, color: "bg-yellow-500", textColor: "text-yellow-600" },
    { name: "platinum", label: "플래티넘", min: 20000, max: Infinity, color: "bg-purple-500", textColor: "text-purple-600" },
  ];

  const getCurrentLevel = () => {
    return levels.find(level => 
      currentPoints >= level.min && currentPoints <= level.max
    ) || levels[0];
  };

  const getNextLevel = () => {
    const current = getCurrentLevel();
    const currentIndex = levels.findIndex(l => l.name === current.name);
    return levels[currentIndex + 1] || null;
  };

  const current = getCurrentLevel();
  const next = getNextLevel();
  
  // Calculate progress to next level
  const progressToNext = next 
    ? ((currentPoints - current.min) / (next.min - current.min)) * 100
    : 100;

  const pointsToNext = next ? next.min - currentPoints : 0;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-green-600" />
              <h3 className="font-semibold text-lg">탄소 포인트 진행도</h3>
            </div>
            <Badge variant="secondary" className={cn("font-medium", current.textColor)}>
              {current.label}
            </Badge>
          </div>

          {/* Current Points Display */}
          <div className="flex items-center justify-between">
            <div>
              <motion.div 
                className="text-2xl font-bold text-green-600"
                initial={animate ? { scale: 0.8, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                {currentPoints.toLocaleString()}P
              </motion.div>
              <p className="text-sm text-slate-600">현재 보유 포인트</p>
            </div>
            {next && (
              <div className="text-right">
                <div className="text-lg font-semibold text-slate-700">
                  {pointsToNext.toLocaleString()}P
                </div>
                <p className="text-sm text-slate-600">다음 레벨까지</p>
              </div>
            )}
          </div>

          {/* Animated Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-slate-700">
                {current.label}
              </span>
              {next && (
                <span className="text-sm font-medium text-slate-700">
                  {next.label}
                </span>
              )}
            </div>
            
            <div className="relative">
              <Progress 
                value={Math.min(progressToNext, 100)} 
                className="h-3 bg-slate-200"
              />
              
              {/* Animated progress overlay */}
              {animate && (
                <motion.div
                  className={cn("absolute top-0 left-0 h-3 rounded-full", current.color)}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(progressToNext, 100)}%` }}
                  transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
                />
              )}
              
              {/* Progress percentage */}
              <motion.div 
                className="absolute inset-0 flex items-center justify-center"
                initial={animate ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 1.8 }}
              >
                <span className="text-xs font-medium text-white mix-blend-difference">
                  {Math.round(progressToNext)}%
                </span>
              </motion.div>
            </div>
            
            <div className="flex justify-between text-xs text-slate-500">
              <span>{current.min.toLocaleString()}P</span>
              {next && <span>{next.min.toLocaleString()}P</span>}
            </div>
          </div>

          {/* Level Benefits (if showDetails is true) */}
          {showDetails && (
            <motion.div 
              className="bg-slate-50 rounded-lg p-4 space-y-3"
              initial={animate ? { opacity: 0, y: 20 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-yellow-500" />
                <span className="font-medium text-sm">현재 레벨 혜택</span>
              </div>
              
              <div className="text-sm text-slate-600 space-y-1">
                {current.name === 'bronze' && (
                  <>
                    <div>• 기본 포인트 적립률 100%</div>
                    <div>• 포인트샵 이용 가능</div>
                  </>
                )}
                {current.name === 'silver' && (
                  <>
                    <div>• 포인트 적립률 110%</div>
                    <div>• 실버 전용 상품 구매 가능</div>
                    <div>• 월 1회 무료 배송</div>
                  </>
                )}
                {current.name === 'gold' && (
                  <>
                    <div>• 포인트 적립률 125%</div>
                    <div>• 골드 전용 상품 구매 가능</div>
                    <div>• 월 3회 무료 배송</div>
                    <div>• 우선 고객 지원</div>
                  </>
                )}
                {current.name === 'platinum' && (
                  <>
                    <div>• 포인트 적립률 150%</div>
                    <div>• 모든 상품 구매 가능</div>
                    <div>• 무제한 무료 배송</div>
                    <div>• VIP 고객 지원</div>
                    <div>• 연간 보너스 포인트</div>
                  </>
                )}
              </div>

              {next && (
                <div className="border-t pt-3 mt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-blue-500" />
                    <span className="font-medium text-sm text-blue-600">다음 레벨 혜택</span>
                  </div>
                  <div className="text-sm text-slate-600">
                    {next.name === 'silver' && '포인트 적립률 110% + 월 1회 무료 배송'}
                    {next.name === 'gold' && '포인트 적립률 125% + 월 3회 무료 배송 + 우선 지원'}
                    {next.name === 'platinum' && '포인트 적립률 150% + 무제한 무료 배송 + VIP 지원'}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}