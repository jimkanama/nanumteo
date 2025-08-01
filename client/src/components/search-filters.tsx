import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Filter,
  MapPin,
  Tag,
  Calendar,
  Sliders,
  RotateCcw,
  Search
} from "lucide-react";

interface SearchFiltersProps {
  onFiltersChange: (filters: any) => void;
  initialFilters?: any;
  isVisible?: boolean;
}

const MATERIAL_CATEGORIES = [
  { value: "토목자재", label: "토목자재" },
  { value: "건축자재", label: "건축자재" },
  { value: "인테리어자재", label: "인테리어자재" },
  { value: "조경자재", label: "조경자재" },
  { value: "기타", label: "기타" },
];

const MATERIAL_CONDITIONS = [
  { value: "excellent", label: "최상" },
  { value: "good", label: "양호" },
  { value: "fair", label: "보통" },
  { value: "poor", label: "불량" },
];

const DATE_RANGES = [
  { value: "today", label: "오늘" },
  { value: "week", label: "1주일" },
  { value: "month", label: "1개월" },
  { value: "3months", label: "3개월" },
];

const SORT_OPTIONS = [
  { value: "latest", label: "최신순" },
  { value: "oldest", label: "오래된순" },
  { value: "points", label: "포인트순" },
  { value: "quantity", label: "수량순" },
];

// Category color mapping function
const getCategoryColor = (category: string) => {
  switch (category) {
    case "토목자재": return "bg-amber-400";
    case "건축자재": return "bg-blue-400";
    case "인테리어자재": return "bg-green-400";
    case "조경자재": return "bg-purple-400";
    case "기타": return "bg-slate-400";
    default: return "bg-slate-300";
  }
};

export default function SearchFilters({ onFiltersChange, initialFilters = {}, isVisible = true }: SearchFiltersProps) {
  const [filters, setFilters] = useState({
    category: initialFilters.category || "",
    condition: initialFilters.condition || "",
    location: initialFilters.location || "",
    radius: initialFilters.radius || [5],
    minQuantity: initialFilters.minQuantity || "",
    maxQuantity: initialFilters.maxQuantity || "",
    dateRange: initialFilters.dateRange || "",
    sortBy: initialFilters.sortBy || "latest",
    ...initialFilters
  });

  const handleFilterChange = (key: string, value: any) => {
    // Convert "all" values back to empty strings for the API
    const processedValue = value === "all" ? "" : value;
    const newFilters = { ...filters, [key]: processedValue };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const resetFilters = () => {
    const resetFilters = {
      category: "",
      condition: "",
      location: "",
      radius: [5],
      minQuantity: "",
      maxQuantity: "",
      dateRange: "",
      sortBy: "latest",
    };
    setFilters(resetFilters);
    onFiltersChange(resetFilters);
  };

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => {
    if (key === "radius") return (value as number[])[0] !== 5;
    if (key === "sortBy") return value !== "latest";
    return value !== "";
  });

  if (!isVisible) return null;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="w-5 h-5" />
            검색 필터
          </CardTitle>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              초기화
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Category Filter */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Tag className="w-4 h-4" />
            카테고리
          </Label>
          <Select value={filters.category || "all"} onValueChange={(value) => handleFilterChange("category", value)}>
            <SelectTrigger>
              <SelectValue placeholder="모든 카테고리" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 카테고리</SelectItem>
              {MATERIAL_CATEGORIES.map((category) => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Condition Filter */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Sliders className="w-4 h-4" />
            상태
          </Label>
          <Select value={filters.condition || "all"} onValueChange={(value) => handleFilterChange("condition", value)}>
            <SelectTrigger>
              <SelectValue placeholder="모든 상태" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 상태</SelectItem>
              {MATERIAL_CONDITIONS.map((condition) => (
                <SelectItem key={condition.value} value={condition.value}>
                  {condition.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {/* Location Filter */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            위치
          </Label>
          <Input
            placeholder="지역명 입력 (예: 서울, 부산)"
            value={filters.location}
            onChange={(e) => handleFilterChange("location", e.target.value)}
          />
          
          {/* Radius Slider */}
          {filters.location && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <span className="text-sm text-slate-600">검색 반경</span>
                  <span className="text-xs text-slate-500">*현재위치기준</span>
                </div>
                <Badge variant="outline">{filters.radius[0]}km</Badge>
              </div>
              <Slider
                value={filters.radius}
                onValueChange={(value) => handleFilterChange("radius", value)}
                max={100}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>1km</span>
                <span>100km</span>
              </div>
              
              {/* Visual Material Type Categories */}
              <div className="mt-4">
                <div className="text-xs text-slate-600 mb-2">반경 내 자재 유형</div>
                <div className="grid grid-cols-2 gap-2">
                  {MATERIAL_CATEGORIES.map((category) => (
                    <div
                      key={category.value}
                      onClick={() => handleFilterChange("category", 
                        filters.category === category.value ? "" : category.value
                      )}
                      className={`p-2 rounded-lg border cursor-pointer transition-all hover:shadow-sm ${
                        filters.category === category.value
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${getCategoryColor(category.value)}`}></div>
                        <span className="text-xs font-medium">{category.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Quantity Range */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <Search className="w-4 h-4" />
            수량 범위
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Input
                type="number"
                placeholder="최소"
                value={filters.minQuantity}
                onChange={(e) => handleFilterChange("minQuantity", e.target.value)}
                min="0"
              />
            </div>
            <div>
              <Input
                type="number"
                placeholder="최대"
                value={filters.maxQuantity}
                onChange={(e) => handleFilterChange("maxQuantity", e.target.value)}
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Date Range */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            등록 기간
          </Label>
          <Select value={filters.dateRange || "all"} onValueChange={(value) => handleFilterChange("dateRange", value)}>
            <SelectTrigger>
              <SelectValue placeholder="전체 기간" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 기간</SelectItem>
              {DATE_RANGES.map((range) => (
                <SelectItem key={range.value} value={range.value}>
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {/* Sort Options */}
        <div className="space-y-2">
          <Label>정렬 기준</Label>
          <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange("sortBy", value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Active Filters Summary */}
        {hasActiveFilters && (
          <>
            <Separator />
            <div className="space-y-2">
              <Label className="text-sm text-slate-600">적용된 필터</Label>
              <div className="flex flex-wrap gap-2">
                {filters.category && (
                  <Badge variant="secondary" className="text-xs">
                    카테고리: {filters.category}
                  </Badge>
                )}
                {filters.condition && (
                  <Badge variant="secondary" className="text-xs">
                    상태: {MATERIAL_CONDITIONS.find(c => c.value === filters.condition)?.label}
                  </Badge>
                )}
                {filters.location && (
                  <Badge variant="secondary" className="text-xs">
                    위치: {filters.location} ({filters.radius[0]}km)
                  </Badge>
                )}
                {(filters.minQuantity || filters.maxQuantity) && (
                  <Badge variant="secondary" className="text-xs">
                    수량: {filters.minQuantity || "0"} ~ {filters.maxQuantity || "∞"}
                  </Badge>
                )}
                {filters.dateRange && (
                  <Badge variant="secondary" className="text-xs">
                    기간: {DATE_RANGES.find(d => d.value === filters.dateRange)?.label}
                  </Badge>
                )}
                {filters.sortBy !== "latest" && (
                  <Badge variant="secondary" className="text-xs">
                    정렬: {SORT_OPTIONS.find(s => s.value === filters.sortBy)?.label}
                  </Badge>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}