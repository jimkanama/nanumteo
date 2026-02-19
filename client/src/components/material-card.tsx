import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Star, Gift, Edit, Trash2, Package, Weight, Ruler, Info } from "lucide-react";
import type { Material } from "@shared/schema";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

interface MaterialCardProps {
  material: Material & {
    averageRating?: number;
    reviewCount?: number;
  };
  onRequest?: (materialId: string) => void;
  onEdit?: (materialId: string) => void;
  onDelete?: (materialId: string) => void;
  isOwned?: boolean; // 사용자가 소유한 자재인지 여부
}

export default function MaterialCard({ material, onRequest, onEdit, onDelete, isOwned = false }: MaterialCardProps) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [realAddress, setRealAddress] = useState<string | null>(null);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // 좌표를 실제 주소로 변환하는 함수
  const reverseGeocodeCoordinates = async (lat: number, lng: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&countrycodes=kr`
      );
      
      if (!response.ok) {
        throw new Error('Reverse geocoding request failed');
      }
      
      const data = await response.json();
      
      if (data && data.display_name) {
        const address = data.address;
        let formattedAddress = "";
        
        if (address) {
          const parts = [];
          
          // Add city/district
          if (address.city) parts.push(address.city);
          else if (address.county) parts.push(address.county);
          
          // Add district/town
          if (address.borough) parts.push(address.borough);
          else if (address.town) parts.push(address.town);
          else if (address.suburb) parts.push(address.suburb);
          
          // Add neighbourhood/quarter
          if (address.neighbourhood) parts.push(address.neighbourhood);
          else if (address.quarter) parts.push(address.quarter);
          
          formattedAddress = parts.join(" ") || data.display_name.split(",").slice(0, 3).join(",");
        } else {
          formattedAddress = data.display_name.split(",").slice(0, 3).join(",");
        }
        
        return formattedAddress;
      } else {
        throw new Error('No address found');
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  };

  // 좌표 형태 주소를 실제 주소로 변환
  useEffect(() => {
    const address = material.location?.address;
    if (address && address.includes("위도") && address.includes("경도") && material.location?.lat && material.location?.lng) {
      setIsLoadingAddress(true);
      reverseGeocodeCoordinates(material.location.lat, material.location.lng)
        .then((convertedAddress) => {
          if (convertedAddress) {
            setRealAddress(convertedAddress);
          }
        })
        .finally(() => {
          setIsLoadingAddress(false);
        });
    }
  }, [material.location]);

  // 표시할 주소 결정
  const getDisplayAddress = (fullAddress = false) => {
    const address = material.location?.address;
    if (!address) return "위치 정보 없음";
    
    // 실제 주소로 변환된 경우
    if (realAddress) {
      return fullAddress ? realAddress : realAddress.split(" ").slice(0, 2).join(" ");
    }
    
    // 로딩 중인 경우
    if (isLoadingAddress) {
      return "주소 검색중...";
    }
    
    // 좌표 형태 주소인 경우
    if (address.includes("위도") && address.includes("경도")) {
      return "사용자 현재 위치";
    }
    
    // 일반 주소인 경우
    return fullAddress ? address : address.split(" ").slice(0, 2).join(" ");
  };

  const handleFavorite = () => {
    setIsFavorited(!isFavorited);
    toast({
      title: isFavorited ? "관심 목록에서 제거됨" : "관심 목록에 추가됨",
      description: material.title,
    });
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "토목자재": "bg-amber-400",
      "건축자재": "bg-blue-400", 
      "인테리어자재": "bg-green-400",
      "조경자재": "bg-purple-400",
      "기타": "bg-slate-400",
    };
    return colors[category] || colors["기타"];
  };

  const getConditionText = (condition: string) => {
    const texts: Record<string, string> = {
      "new": "새제품",
      "like-new": "거의 새것",
      "good": "양호",
      "fair": "보통", 
      "poor": "불량",
      "used": "사용감",
      "repair_needed": "재가공 필요",
    };
    return texts[condition] || condition;
  };

  const getConditionColor = (condition: string) => {
    const colors: Record<string, string> = {
      "new": "text-primary",
      "used": "text-yellow-600",
      "repair_needed": "text-orange-600",
    };
    return colors[condition] || "text-slate-600";
  };

  return (
    <Card className="overflow-hidden rounded-2xl border-0 premium-shadow hover:premium-shadow-lg transition-all duration-300 hover:-translate-y-1">
      <div className="relative overflow-hidden">
        {material.images && material.images.length > 0 ? (
          <img
            src={material.images[0]}
            alt={material.title}
            className={`w-full h-48 object-cover hover:scale-105 transition-transform duration-500 ${
              material.status === 'shared' ? 'blur-sm filter grayscale' : ''
            }`}
          />
        ) : (
          <div className={`w-full h-48 bg-slate-100 flex items-center justify-center ${
            material.status === 'shared' ? 'blur-sm filter grayscale' : ''
          }`}>
            <div className="text-slate-400 text-center">
              <svg className="w-12 h-12 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
              </svg>
              <p className="text-sm">이미지 없음</p>
            </div>
          </div>
        )}
        
        {/* 나눔완료 오버레이 */}
        {material.status === 'shared' && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-6 py-3 rounded-xl font-bold text-lg shadow-xl">
              ✓ 나눔완료
            </div>
          </div>
        )}
        
        <div className="absolute top-3 left-3">
          <Badge className={`${getCategoryColor(material.category)} text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm`}>
            {material.category}
          </Badge>
        </div>
        
        <div className="absolute top-3 right-3">
          <Badge variant="secondary" className="bg-white/95 backdrop-blur-sm text-slate-700 text-xs shadow-sm rounded-full px-3 py-1">
            <MapPin className="w-3 h-3 mr-1 text-primary" />
            {getDisplayAddress(false)}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-5">
        {/* 자재 기본 정보 */}
        <div className="mb-3">
          <h4 className="font-bold text-slate-900 text-lg mb-1">
            {material.materialName || material.title}
          </h4>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Info className="w-3 h-3" />
            <span>자재종류: {material.category}</span>
          </div>
        </div>

        {/* 상세 정보 그리드 */}
        <div className="grid grid-cols-2 gap-3 text-sm mb-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Ruler className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600">규격:</span>
              <span className="font-medium">{material.specifications || '규격 미상'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Package className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600">수량:</span>
              <span className="font-medium">{material.quantity || material.volume || '1'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Weight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600">예상무게:</span>
              <span className="font-medium">{material.estimatedWeight || material.weight || '미상'}</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Star className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600">자재상태:</span>
              <span className={`font-medium ${getConditionColor(material.condition)}`}>
                {getConditionText(material.condition)}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-3 h-3 text-slate-400 mt-0.5" />
              <div>
                <span className="text-slate-600">현장위치:</span>
                <div className="font-medium text-xs text-slate-700 leading-tight">
                  {getDisplayAddress(true)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 추가설명 */}
        {material.description && (
          <div className="mb-4 p-3 bg-slate-50/70 rounded-xl">
            <div className="text-xs text-slate-600 mb-1">추가설명</div>
            <p className="text-sm text-slate-700 line-clamp-2">{material.description}</p>
          </div>
        )}
        
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center text-sm text-slate-600">
            <svg className="w-4 h-4 text-primary mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
            </svg>
            <span>탄소절감 <span className="font-semibold text-emerald-600">+{material.points}P</span></span>
          </div>
          
          {(material.averageRating || material.reviewCount) && (
            <div className="flex items-center text-sm text-slate-600">
              <div className="flex text-yellow-400 mr-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3 h-3 ${
                      i < Math.floor(material.averageRating || 0)
                        ? "fill-current"
                        : "stroke-current fill-transparent"
                    }`}
                  />
                ))}
              </div>
              <span className="font-medium">{material.averageRating?.toFixed(1) || "0.0"}</span>
              {material.reviewCount && (
                <span className="text-slate-400 ml-1">({material.reviewCount})</span>
              )}
            </div>
          )}
        </div>
        
        {isOwned ? (
          // 내 자재인 경우 수정/삭제 버튼 표시
          <div className="flex space-x-2">
            <Button
              onClick={() => onEdit?.(material.id)}
              variant="outline"
              className="flex-1 font-bold rounded-xl"
              disabled={material.status === 'shared'}
            >
              <Edit className="w-4 h-4 mr-2" />
              수정하기
            </Button>
            <Button
              onClick={() => onDelete?.(material.id)}
              variant="destructive"
              className="flex-1 font-bold rounded-xl"
              disabled={material.status === 'shared'}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              삭제하기
            </Button>
          </div>
        ) : (
          // 다른 사용자의 자재인 경우 기존 버튼들 표시
          <div className="flex space-x-2">
            <Button
              onClick={() => onRequest?.(material.id)}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 font-bold rounded-xl shadow-sm hover:shadow-md transition-all"
              disabled={material.status !== "available"}
            >
              {material.status === "available" ? (
                <>
                  <Gift className="w-4 h-4 mr-2" />
                  신청하기
                </>
              ) : material.status === "shared" ? (
                "나눔완료"
              ) : (
                "예약됨"
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleFavorite}
              className={`rounded-xl ${isFavorited ? "text-red-500 border-red-200" : ""}`}
              disabled={material.status === 'shared'}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? "fill-current" : ""}`} />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
