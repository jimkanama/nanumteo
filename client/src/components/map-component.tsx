import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, MapPin, Minus, Plus, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/use-auth';

// Types
interface Location {
  lat: number;
  lng: number;
}

interface Material {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  condition: string;
  location?: Location;
  address?: string;
  carbonSavings: number;
  createdAt?: string;
  userId?: string;
  userName?: string;
  images?: string[];
  notes?: string;
  customMaterialName?: string;
}

interface MapComponentProps {
  materials: Material[];
  center: Location;
  currentLocation?: Location | null;
  isLoadingLocation?: boolean;
  radius: number;
  onRadiusChange?: (radius: number) => void;
}

// Global declarations for Leaflet
declare global {
  interface Window {
    L: any;
  }
}

function MapComponent({ 
  materials, 
  center,
  currentLocation, 
  isLoadingLocation = false,
  radius = 5,
  onRadiusChange
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const radiusCircleRef = useRef<any>(null);
  const [selectedRadius, setSelectedRadius] = useState(radius);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [focusedMarkerIndex, setFocusedMarkerIndex] = useState(-1);
  const [isKeyboardNavigating, setIsKeyboardNavigating] = useState(false);
  const [announceText, setAnnounceText] = useState("");
  const [requestForm, setRequestForm] = useState({
    message: '',
    requesterLocation: '',
    requestedQuantity: 1
  });
  
  const { user } = useAuth();

  // Request material mutation
  const requestMutation = useMutation({
    mutationFn: async (requestData: any) => {
      const response = await fetch('/api/materials/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send request');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "나눔 요청 전송됨",
        description: "자재 등록자에게 나눔 요청이 전송되었습니다.",
      });
      setRequestDialogOpen(false);
      setRequestForm({ message: '', requesterLocation: '', requestedQuantity: 1 });
      queryClient.invalidateQueries({ queryKey: ['/api/requests/sent'] });
    },
    onError: (error: Error) => {
      toast({
        title: "요청 전송 실패",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Handle material request
  const handleRequestMaterial = () => {
    if (!selectedMaterial || !user) return;

    requestMutation.mutate({
      materialId: selectedMaterial.id,
      message: requestForm.message,
      requesterLocation: requestForm.requesterLocation,
      requestedQuantity: requestForm.requestedQuantity
    });
  };

  // Update radius circle on map
  const updateRadiusCircle = (location: Location, radiusKm: number) => {
    if (!mapInstanceRef.current || !window.L) return;

    // Remove existing circle
    if (radiusCircleRef.current) {
      mapInstanceRef.current.removeLayer(radiusCircleRef.current);
    }

    // Add new circle
    radiusCircleRef.current = window.L.circle([location.lat, location.lng], {
      radius: radiusKm * 1000, // Convert km to meters
      color: '#3B82F6',
      weight: 2,
      opacity: 0.7,
      fillColor: '#3B82F6',
      fillOpacity: 0.1
    }).addTo(mapInstanceRef.current);
  };

  // Update radius 
  const handleRadiusChange = (newRadius: string) => {
    const radiusValue = parseInt(newRadius);
    setSelectedRadius(radiusValue);
    onRadiusChange?.(radiusValue);
    
    const defaultCenter = { lat: 37.5665, lng: 126.9780 }; // Seoul as default
    const locationToUse = currentLocation || center || defaultCenter;
    updateRadiusCircle(locationToUse, radiusValue);
    
    // Announce radius change for screen readers
    setAnnounceText(`검색 반경이 ${radiusValue}km로 변경되었습니다`);
  };

  // Keyboard navigation for markers
  const handleKeyboardNavigation = useCallback((event: KeyboardEvent) => {
    if (!isKeyboardNavigating || !markersRef.current.length) return;

    const visibleMarkers = markersRef.current;
    
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        setFocusedMarkerIndex(prev => {
          const newIndex = prev <= 0 ? visibleMarkers.length - 1 : prev - 1;
          const material = materials.find(m => m.id === visibleMarkers[newIndex]?.materialId);
          if (material) {
            setAnnounceText(`${material.name}, ${material.category}, ${material.condition} 상태`);
            // Focus on the marker
            if (mapInstanceRef.current && material.location) {
              mapInstanceRef.current.setView([material.location.lat, material.location.lng], 15);
            }
          }
          return newIndex;
        });
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        setFocusedMarkerIndex(prev => {
          const newIndex = prev >= visibleMarkers.length - 1 ? 0 : prev + 1;
          const material = materials.find(m => m.id === visibleMarkers[newIndex]?.materialId);
          if (material) {
            setAnnounceText(`${material.name}, ${material.category}, ${material.condition} 상태`);
            // Focus on the marker
            if (mapInstanceRef.current && material.location) {
              mapInstanceRef.current.setView([material.location.lat, material.location.lng], 15);
            }
          }
          return newIndex;
        });
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (focusedMarkerIndex >= 0 && visibleMarkers[focusedMarkerIndex]) {
          const materialId = visibleMarkers[focusedMarkerIndex].materialId;
          const material = materials.find(m => m.id === materialId);
          if (material) {
            // Open popup
            visibleMarkers[focusedMarkerIndex].marker.openPopup();
            setAnnounceText(`${material.name} 상세 정보가 열렸습니다`);
          }
        }
        break;
      case 'Escape':
        event.preventDefault();
        setIsKeyboardNavigating(false);
        setFocusedMarkerIndex(-1);
        setAnnounceText("키보드 네비게이션이 비활성화되었습니다");
        break;
    }
  }, [isKeyboardNavigating, focusedMarkerIndex, materials]);

  // Attach keyboard event listeners
  useEffect(() => {
    if (isKeyboardNavigating) {
      document.addEventListener('keydown', handleKeyboardNavigation);
      return () => document.removeEventListener('keydown', handleKeyboardNavigation);
    }
  }, [isKeyboardNavigating, handleKeyboardNavigation]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || !window.L || mapInstanceRef.current) return;

    // Default center if not provided
    const mapCenter = center || { lat: 37.5665, lng: 126.9780 }; // Seoul as default

    // Create map instance with all default controls disabled
    const mapInstance = window.L.map(mapRef.current, {
      zoomControl: false, // Hide default OpenStreetMap +/- buttons
      attributionControl: false, // Hide attribution
      doubleClickZoom: false, // Disable double click zoom
      scrollWheelZoom: true, // Keep scroll wheel zoom
      touchZoom: true, // Keep touch zoom
      boxZoom: false, // Disable box zoom
      keyboard: false // Disable keyboard navigation
    }).setView([mapCenter.lat, mapCenter.lng], 12);

    // Add tile layer (OpenStreetMap) without attribution
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: ''
    }).addTo(mapInstance);

    mapInstanceRef.current = mapInstance;

    // Add initial radius circle with current selected radius
    updateRadiusCircle(mapCenter, selectedRadius);

    return () => {
      // Clean up markers
      markersRef.current.forEach(markerData => {
        if (mapInstanceRef.current && markerData?.marker) {
          mapInstanceRef.current.removeLayer(markerData.marker);
        }
      });
      markersRef.current = [];
      
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update radius when prop changes or location changes
  useEffect(() => {
    setSelectedRadius(radius);
    const defaultCenter = { lat: 37.5665, lng: 126.9780 }; // Seoul as default
    const locationToUse = currentLocation || center || defaultCenter;
    updateRadiusCircle(locationToUse, selectedRadius);
  }, [radius, currentLocation, center, selectedRadius]);

  // Update materials markers when materials change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;

    // If no materials, clear all markers and return
    if (!materials || materials.length === 0) {
      markersRef.current.forEach(markerData => {
        if (mapInstanceRef.current && markerData?.marker) {
          mapInstanceRef.current.removeLayer(markerData.marker);
        }
      });
      markersRef.current = [];
      return;
    }

    // Get marker style based on material category with Google Maps style pin design
    const getMarkerStyle = (category: string) => {
      const styles: Record<string, { color: string; html: string }> = {
        '토목자재': { 
          color: '#8B5CF6',
          html: `
            <div style="position: relative; width: 32px; height: 44px;">
              <div style="
                position: absolute;
                bottom: 6px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                background: #8B5CF6;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  font-size: 16px;
                  color: white;
                  font-weight: bold;
                ">🏗️</div>
              </div>
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 12px solid #8B5CF6;
              "></div>
            </div>
          `
        },
        '건축자재': { 
          color: '#F59E0B',
          html: `
            <div style="position: relative; width: 32px; height: 44px;">
              <div style="
                position: absolute;
                bottom: 6px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                background: #F59E0B;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  font-size: 16px;
                  color: white;
                  font-weight: bold;
                ">🧱</div>
              </div>
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 12px solid #F59E0B;
              "></div>
            </div>
          `
        },
        '인테리어자재': { 
          color: '#10B981',
          html: `
            <div style="position: relative; width: 32px; height: 44px;">
              <div style="
                position: absolute;
                bottom: 6px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                background: #10B981;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  font-size: 16px;
                  color: white;
                  font-weight: bold;
                ">🎨</div>
              </div>
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 12px solid #10B981;
              "></div>
            </div>
          `
        },
        '조경자재': { 
          color: '#3B82F6',
          html: `
            <div style="position: relative; width: 32px; height: 44px;">
              <div style="
                position: absolute;
                bottom: 6px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                background: #3B82F6;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  font-size: 16px;
                  color: white;
                  font-weight: bold;
                ">🌿</div>
              </div>
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 12px solid #3B82F6;
              "></div>
            </div>
          `
        },
        '기타': { 
          color: '#9370DB',
          html: `
            <div style="position: relative; width: 32px; height: 44px;">
              <div style="
                position: absolute;
                bottom: 6px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                background: #9370DB;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  font-size: 16px;
                  color: white;
                  font-weight: bold;
                ">📦</div>
              </div>
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 12px solid #9370DB;
              "></div>
            </div>
          `
        }
      };
      return styles[category] || styles['기타'];
    };

    // Calculate distance function
    const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const R = 6371; // Earth's radius in kilometers
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    // Get reference location (current location or center)
    const defaultCenter = { lat: 37.5665, lng: 126.9780 }; // Seoul as default
    const referenceLocation = currentLocation || center || defaultCenter;

    // Get materials within radius
    const visibleMaterials = materials.filter((material) => {
      // Skip materials without location data
      if (!material.location || !material.location.lat || !material.location.lng) {
        return false;
      }
      
      // Calculate distance from reference location
      const distance = calculateDistance(
        referenceLocation.lat,
        referenceLocation.lng,
        material.location.lat,
        material.location.lng
      );
      
      // Only include materials within the selected radius
      return distance <= selectedRadius;
    });

    // Remove markers that are no longer needed
    const currentMaterialIds = new Set(visibleMaterials.map(m => m.id));
    markersRef.current = markersRef.current.filter(({ materialId, marker }) => {
      if (!currentMaterialIds.has(materialId)) {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.removeLayer(marker);
        }
        return false;
      }
      return true;
    });

    // Get existing marker IDs
    const existingMarkerIds = new Set(markersRef.current.map(m => m.materialId));

    // Add markers for new materials
    visibleMaterials.forEach((material) => {
      // Skip if marker already exists
      if (existingMarkerIds.has(material.id)) {
        return;
      }
      
      const markerStyle = getMarkerStyle(material.category);
      
      // Create custom marker with Google Maps style pin design
      const customIcon = window.L.divIcon({
        html: markerStyle.html,
        iconSize: [32, 44],
        iconAnchor: [16, 42],
        className: 'custom-material-marker'
      });
      
      const marker = window.L.marker([material.location.lat, material.location.lng], {
        icon: customIcon
      }).addTo(mapInstanceRef.current);

      // Add popup with detailed material info
      const conditionText = material.condition === 'new' ? '새 제품' : material.condition === 'used' ? '사용감 있음' : '폐자재';
      const conditionColor = material.condition === 'new' ? '#10B981' : material.condition === 'used' ? '#F59E0B' : '#EF4444';
      const createdDate = material.createdAt ? new Date(material.createdAt).toLocaleDateString('ko-KR') : '날짜 없음';
      
      const displayName = material.category === '기타' && material.customMaterialName 
        ? material.customMaterialName 
        : material.name;
      
      const popupContent = `
        <div style="
          padding: 16px;
          min-width: 280px;
          font-family: system-ui, -apple-system, sans-serif;
        ">
          <div style="
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
          ">
            <div style="
              width: 24px;
              height: 24px;
              background: ${markerStyle.color};
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
            ">${material.category === '토목자재' ? '🏗️' : 
               material.category === '건축자재' ? '🧱' : 
               material.category === '인테리어자재' ? '🎨' : 
               material.category === '조경자재' ? '🌿' : '📦'}</div>
            <h3 style="
              margin: 0;
              font-size: 18px;
              font-weight: 600;
              color: #1f2937;
            ">${displayName}</h3>
          </div>
          
          <div style="margin-bottom: 12px;">
            <div style="
              display: inline-block;
              background: ${conditionColor};
              color: white;
              padding: 4px 8px;
              border-radius: 12px;
              font-size: 12px;
              font-weight: 500;
              margin-right: 8px;
            ">${conditionText}</div>
            <div style="
              display: inline-block;
              background: #e5e7eb;
              color: #374151;
              padding: 4px 8px;
              border-radius: 12px;
              font-size: 12px;
              font-weight: 500;
            ">${material.category}</div>
          </div>
          
          <div style="margin-bottom: 12px; color: #6b7280;">
            <div style="margin-bottom: 4px;">
              <span style="font-weight: 500;">수량:</span> ${material.quantity}${material.unit}
            </div>
            <div style="margin-bottom: 4px;">
              <span style="font-weight: 500;">탄소 절약:</span> ${typeof material.carbonSavings === 'number' ? material.carbonSavings.toFixed(1) : '0.0'}kg CO₂
            </div>
            <div style="margin-bottom: 4px;">
              <span style="font-weight: 500;">등록일:</span> ${createdDate}
            </div>
            ${material.address ? `<div style="margin-bottom: 4px;">
              <span style="font-weight: 500;">위치:</span> ${material.address}
            </div>` : ''}
          </div>
          
          ${material.notes ? `
            <div style="
              background: #f9fafb;
              padding: 8px;
              border-radius: 6px;
              margin-bottom: 12px;
              font-size: 14px;
              color: #374151;
            ">
              <div style="font-weight: 500; margin-bottom: 4px;">상세 설명:</div>
              ${material.notes}
            </div>
          ` : ''}
          
          <button 
            onclick="window.requestMaterial && window.requestMaterial('${material.id}')"
            style="
              width: 100%;
              background: #3b82f6;
              color: white;
              border: none;
              padding: 12px 16px;
              border-radius: 8px;
              font-size: 14px;
              font-weight: 500;
              cursor: pointer;
              transition: background-color 0.2s;
            "
            onmouseover="this.style.background='#2563eb'"
            onmouseout="this.style.background='#3b82f6'"
          >
            🤝 나눔요청하기
          </button>
        </div>
      `;
      
      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'custom-popup'
      });

      markersRef.current.push({ materialId: material.id, marker });
    });

    // Highlight focused marker if keyboard navigation is active
    if (isKeyboardNavigating && focusedMarkerIndex >= 0 && markersRef.current[focusedMarkerIndex]) {
      const focusedMarker = markersRef.current[focusedMarkerIndex].marker;
      if (focusedMarker && focusedMarker.getElement) {
        // Add highlight effect to focused marker
        const element = focusedMarker.getElement();
        if (element) {
          element.style.transform = 'scale(1.2)';
          element.style.zIndex = '1000';
          element.style.filter = 'drop-shadow(0 0 10px rgba(59, 130, 246, 0.8))';
        }
      }
    }

    // Remove highlight from other markers
    markersRef.current.forEach((markerData, index) => {
      if (index !== focusedMarkerIndex && markerData.marker && markerData.marker.getElement) {
        const element = markerData.marker.getElement();
        if (element) {
          element.style.transform = 'scale(1)';
          element.style.zIndex = '500';
          element.style.filter = 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3))';
        }
      }
    });

    // Global function for requesting materials from popup
    window.requestMaterial = (materialId: string) => {
      const material = materials.find(m => m.id === materialId);
      if (material && user) {
        setSelectedMaterial(material);
        setRequestForm(prev => ({ 
          ...prev, 
          requestedQuantity: Math.min(1, material.quantity) 
        }));
        setRequestDialogOpen(true);
      } else if (!user) {
        toast({
          title: "로그인 필요",
          description: "나눔 요청을 하려면 로그인이 필요합니다.",
          variant: "destructive",
        });
      }
    };

  }, [materials, selectedRadius, currentLocation, center, user]);

  if (!window.L) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-gray-600">지도를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Screen reader announcements */}
      <div 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only"
        role="status"
      >
        {announceText}
      </div>

      {/* Map Controls */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-lg border">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-600" />
          <Label htmlFor="radius-select" className="font-medium">검색 반경:</Label>
          <Select 
            value={selectedRadius.toString()} 
            onValueChange={handleRadiusChange}
          >
            <SelectTrigger 
              id="radius-select"
              className="w-32"
              aria-label="검색 반경 선택"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1km</SelectItem>
              <SelectItem value="3">3km</SelectItem>
              <SelectItem value="5">5km</SelectItem>
              <SelectItem value="10">10km</SelectItem>
              <SelectItem value="20">20km</SelectItem>
              <SelectItem value="50">50km</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Keyboard Navigation Toggle */}
        <div className="flex items-center gap-2">
          <Button
            variant={isKeyboardNavigating ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setIsKeyboardNavigating(!isKeyboardNavigating);
              if (!isKeyboardNavigating) {
                setFocusedMarkerIndex(0);
                setAnnounceText("키보드 네비게이션이 활성화되었습니다. 화살표 키로 마커를 탐색하고, Enter 키로 선택하세요.");
              } else {
                setFocusedMarkerIndex(-1);
                setAnnounceText("키보드 네비게이션이 비활성화되었습니다");
              }
            }}
            aria-label={isKeyboardNavigating ? "키보드 네비게이션 비활성화" : "키보드 네비게이션 활성화"}
            className="text-sm font-medium"
          >
            ⌨️ 키보드 네비게이션
          </Button>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Target className="h-4 w-4" />
          {currentLocation ? (
            <span>현재 위치 기준</span>
          ) : (
            <span>기본 위치 기준</span>
          )}
          {isLoadingLocation && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
        </div>
      </div>

      {/* Keyboard Navigation Instructions */}
      {isKeyboardNavigating && (
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm text-blue-800 dark:text-blue-200">
            <strong>키보드 네비게이션 도움말:</strong>
            <ul className="mt-1 space-y-1 text-xs">
              <li>• 화살표 키: 마커 간 이동</li>
              <li>• Enter/스페이스: 마커 정보 보기</li>
              <li>• Escape: 네비게이션 종료</li>
            </ul>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className="relative">
        <div 
          ref={mapRef} 
          className="w-full h-96 bg-gray-100 rounded-lg border"
          style={{ minHeight: '400px' }}
          role="application"
          aria-label="자재 위치 지도"
          tabIndex={isKeyboardNavigating ? 0 : -1}
        />
        
        {/* Map Legend with accessibility */}
        <Card className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm">
          <CardContent className="p-3">
            <h4 className="font-medium text-sm mb-2" id="map-legend-title">자재 유형</h4>
            <div className="space-y-1.5 text-xs" role="list" aria-labelledby="map-legend-title">
              <div className="flex items-center gap-2" role="listitem">
                <div 
                  className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center text-white text-[10px]"
                  aria-label="토목자재 마커"
                >🏗️</div>
                <span>토목자재</span>
              </div>
              <div className="flex items-center gap-2" role="listitem">
                <div 
                  className="w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center text-white text-[10px]"
                  aria-label="건축자재 마커"
                >🧱</div>
                <span>건축자재</span>
              </div>
              <div className="flex items-center gap-2" role="listitem">
                <div 
                  className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center text-white text-[10px]"
                  aria-label="인테리어자재 마커"
                >🎨</div>
                <span>인테리어자재</span>
              </div>
              <div className="flex items-center gap-2" role="listitem">
                <div 
                  className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px]"
                  aria-label="조경자재 마커"
                >🌿</div>
                <span>조경자재</span>
              </div>
              <div className="flex items-center gap-2" role="listitem">
                <div 
                  className="w-4 h-4 bg-purple-600 rounded-full flex items-center justify-center text-white text-[10px]"
                  aria-label="기타 자재 마커"
                >📦</div>
                <span>기타</span>
              </div>
            </div>
            
            {/* Keyboard navigation info in legend */}
            {isKeyboardNavigating && (
              <div className="mt-3 pt-2 border-t border-gray-200">
                <div className="text-xs text-blue-700 font-medium">
                  키보드 네비게이션 활성
                </div>
                {focusedMarkerIndex >= 0 && (
                  <div className="text-xs text-gray-600 mt-1">
                    마커 {focusedMarkerIndex + 1}/{markersRef.current.length}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Material Request Dialog */}
      <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>나눔 요청하기</DialogTitle>
          </DialogHeader>
          {selectedMaterial && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <h4 className="font-medium">{selectedMaterial.name}</h4>
                <p className="text-sm text-gray-600">
                  {selectedMaterial.category} • {selectedMaterial.quantity}{selectedMaterial.unit}
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="requestedQuantity">요청 수량</Label>
                <Input
                  id="requestedQuantity"
                  type="number"
                  min="1"
                  max={selectedMaterial.quantity}
                  value={requestForm.requestedQuantity}
                  onChange={(e) => setRequestForm(prev => ({ 
                    ...prev, 
                    requestedQuantity: parseInt(e.target.value) || 1 
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="requesterLocation">픽업 가능 위치 (선택사항)</Label>
                <Input
                  id="requesterLocation"
                  placeholder="예: 서울시 강남구 역삼동"
                  value={requestForm.requesterLocation}
                  onChange={(e) => setRequestForm(prev => ({ 
                    ...prev, 
                    requesterLocation: e.target.value 
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="message">요청 메시지 (선택사항)</Label>
                <Textarea
                  id="message"
                  placeholder="자재 사용 목적이나 픽업 가능 시간 등을 입력해주세요."
                  value={requestForm.message}
                  onChange={(e) => setRequestForm(prev => ({ 
                    ...prev, 
                    message: e.target.value 
                  }))}
                />
              </div>
              
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setRequestDialogOpen(false)}
                >
                  취소
                </Button>
                <Button 
                  className="flex-1"
                  onClick={handleRequestMaterial}
                  disabled={requestMutation.isPending}
                >
                  {requestMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      전송 중...
                    </>
                  ) : (
                    '요청 전송'
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MapComponent;