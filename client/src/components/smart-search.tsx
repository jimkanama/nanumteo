import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { 
  Search, 
  Clock, 
  TrendingUp, 
  X, 
  Filter,
  MapPin,
  Tag,
  Calendar,
  Sliders
} from "lucide-react";

interface SearchSuggestion {
  id: string;
  text: string;
  type: "material" | "category" | "location";
  count?: number;
}

interface SmartSearchProps {
  onSearch: (query: string, filters?: any) => void;
  placeholder?: string;
  showFilters?: boolean;
}

export default function SmartSearch({ onSearch, placeholder = "자재명, 카테고리, 위치 검색...", showFilters = true }: SmartSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedFilters, setSelectedFilters] = useState({
    category: "",
    condition: "",
    location: "",
    dateRange: ""
  });
  
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Get search suggestions
  const { data: suggestions = [] } = useQuery<SearchSuggestion[]>({
    queryKey: ["/api/search/suggestions", searchQuery],
    queryFn: async () => {
      try {
        if (!searchQuery.trim()) return [];
        const response = await fetch(`/api/search/suggestions?q=${encodeURIComponent(searchQuery)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
      } catch (error) {
        console.warn("Failed to fetch suggestions:", error);
        return [];
      }
    },
    enabled: searchQuery.length > 0,
    retry: false,
    staleTime: 30000, // 30 seconds
  });

  // Get popular searches
  const { data: popularSearches = [] } = useQuery<string[]>({
    queryKey: ["/api/search/popular"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/search/popular");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
      } catch (error) {
        console.warn("Failed to fetch popular searches:", error);
        return [];
      }
    },
    retry: false,
    staleTime: 60000, // 60 seconds
  });

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (query: string) => {
    try {
      if (!query.trim()) return;
      
      // Add to recent searches
      const newRecentSearches = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
      setRecentSearches(newRecentSearches);
      localStorage.setItem("recentSearches", JSON.stringify(newRecentSearches));
      
      // Hide suggestions
      setShowSuggestions(false);
      
      // Perform search
      onSearch(query, selectedFilters);
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setSearchQuery(suggestion.text);
    handleSearch(suggestion.text);
  };

  const handleRecentSearchClick = (query: string) => {
    setSearchQuery(query);
    handleSearch(query);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const handleFilterChange = (filterType: string, value: string) => {
    const newFilters = { ...selectedFilters, [filterType]: value };
    setSelectedFilters(newFilters);
    
    // If there's a search query, re-search with new filters
    if (searchQuery.trim()) {
      onSearch(searchQuery, newFilters);
    }
  };

  const clearFilter = (filterType: string) => {
    handleFilterChange(filterType, "");
  };

  const hasActiveFilters = Object.values(selectedFilters).some(value => value !== "");

  return (
    <div className="relative space-y-4" ref={searchRef}>
      {/* Search Input */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <Input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearch(searchQuery);
              }
            }}
            placeholder={placeholder}
            className="pl-10 pr-20 h-12 text-base"
          />
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
            {showFilters && (
              <Button
                variant={hasActiveFilters ? "default" : "outline"}
                size="sm"
                className="h-8"
                onClick={() => {
                  // Toggle filter panel or show filter modal
                }}
              >
                <Filter className="w-4 h-4" />
              </Button>
            )}
            <Button
              onClick={() => handleSearch(searchQuery)}
              size="sm"
              className="h-8 bg-green-600 hover:bg-green-700"
            >
              검색
            </Button>
          </div>
        </div>

        {/* Search Suggestions Dropdown */}
        {showSuggestions && (
          <Card className="absolute top-full left-0 right-0 mt-2 z-50 max-h-96 overflow-y-auto">
            <CardContent className="p-0">
              {/* Search Suggestions */}
              {suggestions.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Search className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">검색 제안</span>
                  </div>
                  <div className="space-y-2">
                    {suggestions.map((suggestion) => (
                      <div
                        key={suggestion.id}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {suggestion.type === "material" && <Tag className="w-4 h-4 text-blue-500" />}
                          {suggestion.type === "category" && <Filter className="w-4 h-4 text-green-500" />}
                          {suggestion.type === "location" && <MapPin className="w-4 h-4 text-red-500" />}
                          <span className="text-sm">{suggestion.text}</span>
                        </div>
                        {suggestion.count && (
                          <Badge variant="secondary" className="text-xs">
                            {suggestion.count}건
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <>
                  {suggestions.length > 0 && <Separator />}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span className="text-sm font-medium text-slate-700">최근 검색</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearRecentSearches}
                        className="text-xs text-slate-500 hover:text-slate-700 h-6"
                      >
                        <X className="w-3 h-3 mr-1" />
                        지우기
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((search, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="cursor-pointer hover:bg-slate-100 transition-colors"
                          onClick={() => handleRecentSearchClick(search)}
                        >
                          <Clock className="w-3 h-3 mr-1" />
                          {search}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Popular Searches */}
              {popularSearches.length > 0 && suggestions.length === 0 && recentSearches.length === 0 && (
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">인기 검색어</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {popularSearches.slice(0, 8).map((search, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="cursor-pointer hover:bg-blue-100 transition-colors"
                        onClick={() => {
                          setSearchQuery(search);
                          handleSearch(search);
                        }}
                      >
                        <TrendingUp className="w-3 h-3 mr-1" />
                        {search}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Filters when no search query */}
              {!searchQuery && (
                <>
                  <Separator />
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Filter className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700">빠른 필터</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="justify-start h-8 text-xs"
                        onClick={() => {
                          handleFilterChange("category", "건축자재");
                          setShowSuggestions(false);
                        }}
                      >
                        <Tag className="w-3 h-3 mr-1" />
                        건축자재
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="justify-start h-8 text-xs"
                        onClick={() => {
                          handleFilterChange("condition", "excellent");
                          setShowSuggestions(false);
                        }}
                      >
                        <Sliders className="w-3 h-3 mr-1" />
                        최상 상태
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="justify-start h-8 text-xs"
                        onClick={() => {
                          handleFilterChange("dateRange", "week");
                          setShowSuggestions(false);
                        }}
                      >
                        <Calendar className="w-3 h-3 mr-1" />
                        최근 1주일
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="justify-start h-8 text-xs"
                        onClick={() => {
                          // Trigger location-based search
                          setShowSuggestions(false);
                        }}
                      >
                        <MapPin className="w-3 h-3 mr-1" />
                        내 주변
                      </Button>
                    </div>
                  </div>
                </>
              )}

              {/* No results message */}
              {showSuggestions && searchQuery && suggestions.length === 0 && (
                <div className="p-4 text-center text-slate-500">
                  <Search className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm">"{searchQuery}"에 대한 검색 결과가 없습니다.</p>
                  <p className="text-xs mt-1">다른 키워드로 검색해보세요.</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 mt-2">
            {selectedFilters.category && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Tag className="w-3 h-3" />
                {selectedFilters.category}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => clearFilter("category")}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}
            {selectedFilters.condition && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Sliders className="w-3 h-3" />
                {selectedFilters.condition === "excellent" ? "최상" :
                 selectedFilters.condition === "good" ? "양호" :
                 selectedFilters.condition === "fair" ? "보통" : "불량"}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => clearFilter("condition")}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}
            {selectedFilters.dateRange && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {selectedFilters.dateRange === "today" ? "오늘" :
                 selectedFilters.dateRange === "week" ? "1주일" :
                 selectedFilters.dateRange === "month" ? "1개월" : "3개월"}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => clearFilter("dateRange")}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}
            {selectedFilters.location && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {selectedFilters.location}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => clearFilter("location")}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}