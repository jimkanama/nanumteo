import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Minus, Navigation, MapPin, Loader2, Locate, Calendar, Package, Info, HandHeart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/currency";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { Material } from "@shared/schema";

// Leaflet 타입 선언
declare global {
  interface Window {
    L: any;
    requestMaterial?: (materialId: string) => void;
    showMaterialDetails?: (materialId: string) => void;
  }
}

interface MapComponentProps {
  materials: Material[];
  center?: { lat: number; lng: number };
  radius?: number;
  onRadiusChange?: (radius: number) => void;
  onMaterialSelect?: (material: Material) => void;
}

export default function MapComponent({
  materials,
  center = { lat: 37.5665, lng: 126.9780 }, // Default to Seoul
  radius = 5,
  onRadiusChange,
  onMaterialSelect,
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [detailModalMaterial, setDetailModalMaterial] = useState<Material | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState(radius);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const radiusCircleRef = useRef<any>(null);
  const currentLocationMarkerRef = useRef<any>(null);
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  // Handle material request
  const handleMaterialRequest = async (materialId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "로그인 필요",
        description: "나눔 요청을 위해 먼저 로그인해주세요.",
        variant: "destructive",
      });
      return;
    }

    const material = materials.find(m => m.id === materialId);
    if (!material) return;

    try {
      const requestData = {
        message: `${material.title}에 대한 나눔을 요청드립니다.`,
        requesterLocation: user?.location || null,
        requestedQuantity: material.volume,
      };

      await apiRequest("POST", `/api/materials/${materialId}/request`, requestData);
      
      toast({
        title: "나눔 요청 완료",
        description: `${material.title}에 대한 나눔 요청이 전송되었습니다.`,
      });
    } catch (error: any) {
      toast({
        title: "요청 실패",
        description: error.message || "나눔 요청 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  // Setup global functions for material request and detail view from popup
  useEffect(() => {
    window.requestMaterial = (materialId: string) => {
      handleMaterialRequest(materialId);
    };

    window.showMaterialDetails = (materialId: string) => {
      const material = materials.find(m => m.id === materialId);
      if (material) {
        setDetailModalMaterial(material);
      }
    };
    
    return () => {
      delete window.requestMaterial;
      delete window.showMaterialDetails;
    };
  }, [materials, handleMaterialRequest, toast]);

  const radiusOptions = [
    { value: 5, label: "5km 이내" },
    { value: 10, label: "10km 이내" },
    { value: 20, label: "20km 이내" },
    { value: 30, label: "30km 이내" },
    { value: 50, label: "50km 이내" },
    { value: 100, label: "100km 이내" },
    { value: 200, label: "200km 이내" }
  ];

  // Get current location using browser GPS
  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        title: "위치 서비스 불가",
        description: "브라우저에서 위치 서비스를 지원하지 않습니다.",
        variant: "destructive",
      });
      return;
    }

    setIsGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newLocation = { lat: latitude, lng: longitude };
        setCurrentLocation(newLocation);
        
        if (mapInstanceRef.current) {
          // Move map to current location
          mapInstanceRef.current.setView([latitude, longitude], 14);
          
          // Add current location marker
          if (currentLocationMarkerRef.current) {
            mapInstanceRef.current.removeLayer(currentLocationMarkerRef.current);
          }
          
          const currentLocationIcon = window.L.divIcon({
            html: '<div style="background: #3b82f6; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>',
            iconSize: [22, 22],
            iconAnchor: [11, 11],
            className: 'current-location-marker'
          });
          
          currentLocationMarkerRef.current = window.L.marker([latitude, longitude], {
            icon: currentLocationIcon
          }).addTo(mapInstanceRef.current);
          
          updateRadiusCircle(newLocation, selectedRadius);
        }
        
        setIsGettingLocation(false);
        toast({
          title: "현재 위치 확인",
          description: "현재 위치로 지도를 이동했습니다.",
        });
      },
      (error) => {
        setIsGettingLocation(false);
        let errorMessage = "위치를 가져올 수 없습니다.";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "위치 접근 권한이 거부되었습니다. 브라우저 설정에서 위치 권한을 허용해주세요.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "위치 정보를 사용할 수 없습니다.";
            break;
          case error.TIMEOUT:
            errorMessage = "위치 요청 시간이 초과되었습니다.";
            break;
        }
        
        toast({
          title: "위치 오류",
          description: errorMessage,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5분
      }
    );
  };

  // Update radius circle on map
  const updateRadiusCircle = (location: { lat: number; lng: number }, radiusKm: number) => {
    if (!mapInstanceRef.current || !window.L) return;
    
    // Remove existing circle
    if (radiusCircleRef.current) {
      mapInstanceRef.current.removeLayer(radiusCircleRef.current);
    }
    
    // Add new circle
    radiusCircleRef.current = window.L.circle([location.lat, location.lng], {
      color: '#3b82f6',
      fillColor: '#3b82f6',
      fillOpacity: 0.1,
      radius: radiusKm * 1000, // Convert km to meters
      weight: 2,
    }).addTo(mapInstanceRef.current);
  };

  // Handle radius change
  const handleRadiusChange = (newRadius: string) => {
    const radiusValue = parseInt(newRadius);
    setSelectedRadius(radiusValue);
    onRadiusChange?.(radiusValue);
    
    const locationToUse = currentLocation || center;
    updateRadiusCircle(locationToUse, radiusValue);
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || !window.L || mapInstanceRef.current) return;

    // Create map instance with all default controls disabled
    const mapInstance = window.L.map(mapRef.current, {
      zoomControl: false, // Hide default OpenStreetMap +/- buttons
      attributionControl: false, // Hide attribution
      doubleClickZoom: false, // Disable double click zoom
      scrollWheelZoom: true, // Keep scroll wheel zoom
      touchZoom: true, // Keep touch zoom
      boxZoom: false, // Disable box zoom
      keyboard: false // Disable keyboard navigation
    }).setView([center.lat, center.lng], 12);

    // Add tile layer (OpenStreetMap) without attribution
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: ''
    }).addTo(mapInstance);

    mapInstanceRef.current = mapInstance;

    // Add initial radius circle with current selected radius
    updateRadiusCircle(center, selectedRadius);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update radius when prop changes or location changes
  useEffect(() => {
    setSelectedRadius(radius);
    const locationToUse = currentLocation || center;
    updateRadiusCircle(locationToUse, selectedRadius);
  }, [radius, currentLocation, center, selectedRadius]);

  // Update materials markers when materials change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(marker);
      }
    });
    markersRef.current = [];

    // If no materials, don't add any markers
    if (!materials || materials.length === 0) return;

    // Get marker style based on material category with beautiful pin design
    const getMarkerStyle = (category: string) => {
      const styles: Record<string, { color: string; shape: string; html: string }> = {
        '토목자재': { 
          color: '#8B5CF6', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <!-- Pin base -->
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
              ">
                <!-- Icon -->
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🏗️</div>
              </div>
              <!-- Pin tip -->
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #7C3AED;
              "></div>
            </div>
          `
        },
        '건축자재': { 
          color: '#F59E0B', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🧱</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #D97706;
              "></div>
            </div>
          `
        },
        '인테리어자재': { 
          color: '#10B981', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #10B981 0%, #059669 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🎨</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #059669;
              "></div>
            </div>
          `
        },
        '조경자재': { 
          color: '#3B82F6', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🌿</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #2563EB;
              "></div>
            </div>
          `
        },
        '기타': { 
          color: '#9370DB', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #9370DB 0%, #7C3AED 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(147, 112, 219, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">📦</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #7C3AED;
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
    const referenceLocation = currentLocation || center;

    // Add markers for materials with actual location data within radius
    materials.forEach((material) => {
      // Skip materials without location data
      if (!material.location || !material.location.lat || !material.location.lng) {
        return;
      }
      
      const location = material.location;
      
      // Calculate distance from reference location
      const distance = calculateDistance(
        referenceLocation.lat,
        referenceLocation.lng,
        location.lat,
        location.lng
      );
      
      // Skip materials outside the selected radius
      if (distance > selectedRadius) {
        return;
      }
      
      const markerStyle = getMarkerStyle(material.category);
      
      // Create custom marker with beautiful pin design
      const customIcon = window.L.divIcon({
        html: markerStyle.html,
        iconSize: [40, 50],
        iconAnchor: [20, 48],
        className: 'custom-material-marker'
      });
      
      const marker = window.L.marker([location.lat, location.lng], {
        icon: customIcon
      }).addTo(mapInstanceRef.current);

      // Add animated popup with detailed material info
      const conditionText = material.condition === 'new' ? '새 제품' : material.condition === 'used' ? '사용감 있음' : '폐자재';
      const conditionColor = material.condition === 'new' ? '#10B981' : material.condition === 'used' ? '#F59E0B' : '#EF4444';
      const createdDate = material.createdAt ? new Date(material.createdAt).toLocaleDateString('ko-KR') : '날짜 없음';
      
      const popupContent = `
        <style>
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          
          @keyframes fadeInScale {
            from {
              opacity: 0;
              transform: scale(0.9);
            }
            to {
              opacity: 1;
              transform: scale(1);
            }
          }
          
          @keyframes bounceIn {
            0% {
              opacity: 0;
              transform: scale(0.3);
            }
            50% {
              opacity: 1;
              transform: scale(1.05);
            }
            70% {
              transform: scale(0.9);
            }
            100% {
              opacity: 1;
              transform: scale(1);
            }
          }
          
          .material-popup {
            animation: slideIn 0.3s ease-out;
          }
          
          .material-header {
            animation: fadeInScale 0.4s ease-out 0.1s both;
          }
          
          .material-stats {
            animation: fadeInScale 0.4s ease-out 0.2s both;
          }
          
          .material-action {
            animation: bounceIn 0.5s ease-out 0.3s both;
          }
          
          .popup-buttons {
            display: flex;
            gap: 8px;
            margin-top: 12px;
          }
          
          .popup-btn {
            flex: 1;
            padding: 8px 12px;
            border: none;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            text-align: center;
          }
          
          .popup-btn-primary {
            background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
            color: white;
            box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
          }
          
          .popup-btn-primary:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
          }
          
          .popup-btn-secondary {
            background: linear-gradient(135deg, #6B7280 0%, #4B5563 100%);
            color: white;
            box-shadow: 0 2px 8px rgba(107, 114, 128, 0.3);
          }
          
          .popup-btn-secondary:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(107, 114, 128, 0.4);
          }
          
          .stat-item {
            transition: all 0.2s ease;
          }
          
          .stat-item:hover {
            transform: translateY(-2px);
            background: rgba(59, 130, 246, 0.1);
            border-radius: 8px;
            padding: 4px;
            margin: -4px;
          }
          
          .request-button {
            transition: all 0.3s ease;
            background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%);
          }
          
          .request-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
            background: linear-gradient(135deg, #1D4ED8 0%, #1E40AF 100%);
          }
        </style>
        <div class="material-popup" style="min-width: 280px; max-width: 320px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <div style="margin-bottom: 16px;">
            <h3 style="margin: 0 0 8px 0; font-weight: 700; color: #111827; font-size: 16px; line-height: 1.3;">${material.title}</h3>
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
              <span style="background: ${conditionColor}; color: white; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;">${conditionText}</span>
              <span style="background: #F3F4F6; color: #374151; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 500;">${material.category}</span>
            </div>
            <div style="color: #6B7280; font-size: 12px; margin-bottom: 12px;">
              📍 ${material.location.address || '위치 정보 없음'}
            </div>
          
            <div style="display: flex; justify-content: space-between; color: #374151; font-size: 13px; font-weight: 500; background: #F9FAFB; padding: 8px; border-radius: 6px; margin-bottom: 12px;">
              <span>무게: ${material.weight}kg</span>
              <span>수량: ${material.volume}개</span>
            </div>
          

          
          
          <div class="popup-buttons" style="margin-top: 12px;">
            <button 
              onclick="window.requestMaterial && window.requestMaterial('${material.id}')" 
              class="popup-btn popup-btn-primary"
              style="display: flex; align-items: center; justify-content: center; gap: 4px;"
            >
              <span style="font-size: 14px;">🤝</span>
              나눔요청하기
            </button>
            <button 
              onclick="window.showMaterialDetails && window.showMaterialDetails('${material.id}')" 
              class="popup-btn popup-btn-secondary"
              style="display: flex; align-items: center; justify-content: center; gap: 4px;"
            >
              <span style="font-size: 14px;">ℹ️</span>
              상세정보
            </button>
          </div>
          </div>
        </div>
      `;

      // Bind popup to marker with animation options
      marker.bindPopup(popupContent, {
        maxWidth: 320,
        className: 'animated-material-popup',
        closeButton: true,
        autoClose: true,
        autoPan: true,
        keepInView: true,
        offset: [0, -10]
      });

      marker.on('click', () => {
        setSelectedMaterial(material);
        onMaterialSelect?.(material);
      });

      markersRef.current.push(marker);
    });
  }, []); // Empty dependency array to prevent re-rendering
  
  // Separate effect to update markers only when materials actually change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(marker);
      }
    });
    markersRef.current = [];

    // If no materials, don't add any markers
    if (!materials || materials.length === 0) return;

    // Get marker style based on material category with beautiful pin design
    const getMarkerStyle = (category: string) => {
      const styles: Record<string, { color: string; shape: string; html: string }> = {
        '토목자재': { 
          color: '#8B5CF6', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🏗️</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #7C3AED;
              "></div>
            </div>
          `
        },
        '건축자재': { 
          color: '#EF4444', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🧱</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #DC2626;
              "></div>
            </div>
          `
        },
        '인테리어자재': { 
          color: '#10B981', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #10B981 0%, #059669 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🎨</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #059669;
              "></div>
            </div>
          `
        },
        '조경자재': { 
          color: '#3B82F6', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">🌿</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #2563EB;
              "></div>
            </div>
          `
        },
        '기타': { 
          color: '#9370DB', 
          shape: 'pin',
          html: `
            <div style="position: relative; width: 40px; height: 50px;">
              <div style="
                position: absolute;
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 40px;
                background: linear-gradient(135deg, #9370DB 0%, #7C3AED 100%);
                border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
                border: 3px solid white;
                box-shadow: 0 4px 12px rgba(147, 112, 219, 0.4);
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -60%);
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">📦</div>
              </div>
              <div style="
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 8px solid #7C3AED;
              "></div>
            </div>
          `
        }
      };
      return styles[category] || styles['기타'];
    };

    // Add markers for materials with stable rendering
    const validMaterials = materials.filter(material => 
      material.location && 
      typeof material.location.lat === 'number' && 
      typeof material.location.lng === 'number'
    );

    validMaterials.forEach((material) => {
      const markerStyle = getMarkerStyle(material.category);
      
      // Create custom HTML marker
      const customIcon = window.L.divIcon({
        html: markerStyle.html,
        className: 'custom-marker',
        iconSize: [40, 50],
        iconAnchor: [20, 50],
        popupAnchor: [0, -50]
      });

      const marker = window.L.marker([material.location.lat, material.location.lng], { 
        icon: customIcon 
      });

      // Enhanced popup content
      const popupContent = `
        <div style="font-family: Inter, system-ui, sans-serif; max-width: 300px; padding: 4px;">
          <div style="margin-bottom: 12px;">
            <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600; color: #1f2937; line-height: 1.3;">
              ${material.title || material.description}
            </h3>
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">
              <span style="
                background: ${markerStyle.color}; 
                color: white; 
                padding: 2px 8px; 
                border-radius: 12px; 
                font-size: 12px; 
                font-weight: 500;
              ">${material.category}</span>
              <span style="
                background: #f3f4f6; 
                color: #4b5563; 
                padding: 2px 8px; 
                border-radius: 12px; 
                font-size: 12px;
              ">${material.condition === 'new' ? '새 제품' : material.condition === 'used' ? '사용감 있음' : '폐자재'}</span>
            </div>
          </div>
          
          <div style="margin-bottom: 12px;">
            <p style="margin: 0; font-size: 14px; color: #6b7280; line-height: 1.4;">
              ${material.description && material.description.length > 80 ? material.description.substring(0, 80) + '...' : material.description || '설명 없음'}
            </p>
          </div>
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; padding: 8px; background: #f9fafb; border-radius: 6px;">
            <div>
              <div style="font-size: 11px; color: #6b7280; margin-bottom: 2px;">무게</div>
              <div style="font-size: 13px; font-weight: 600; color: #1f2937;">${Number(material.weight).toLocaleString()}kg</div>
            </div>
            <div>
              <div style="font-size: 11px; color: #6b7280; margin-bottom: 2px;">수량</div>
              <div style="font-size: 13px; font-weight: 600; color: #1f2937;">${Number(material.volume).toLocaleString()}개</div>
            </div>
          </div>
          
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="color: #10b981; font-size: 14px;">🌱</span>
              <span style="font-size: 13px; font-weight: 600; color: #10b981;">
                ${Number(material.carbonSavings).toLocaleString()}kg CO₂ 절약
              </span>
            </div>
            <div style="font-size: 12px; color: #6b7280;">
              ${material.location.address || `위도 ${material.location.lat.toFixed(4)}, 경도 ${material.location.lng.toFixed(4)}`}
            </div>
          </div>
          
          <div style="display: flex; gap: 8px; margin-top: 12px;">
            <button 
              onclick="window.requestMaterial('${material.id}')"
              style="
                flex: 1;
                padding: 8px 12px;
                background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
                color: white;
                border: none;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s ease;
                text-align: center;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
              "
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(59, 130, 246, 0.4)'"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(59, 130, 246, 0.3)'"
            >
              <span style="font-size: 14px;">🤝</span>
              나눔요청하기
            </button>
            <button 
              onclick="window.showMaterialDetails('${material.id}')"
              style="
                flex: 1;
                padding: 8px 12px;
                background: linear-gradient(135deg, #6B7280 0%, #4B5563 100%);
                color: white;
                border: none;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s ease;
                text-align: center;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                box-shadow: 0 2px 8px rgba(107, 114, 128, 0.3);
              "
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(107, 114, 128, 0.4)'"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(107, 114, 128, 0.3)'"
            >
              <span style="font-size: 14px;">ℹ️</span>
              상세정보
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 320,
        className: 'custom-popup'
      });

      if (mapInstanceRef.current) {
        marker.addTo(mapInstanceRef.current);
        markersRef.current.push(marker);
      }
    });
  }, [materials])

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() - 1);
    }
  };



  return (
    <div className="relative w-full h-96 bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
      {/* Map container */}
      <div
        ref={mapRef}
        className="w-full h-full"
        id="map"
      />

      {/* Map controls */}
      <div className="absolute top-4 right-4 space-y-2 z-[1000]">
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={handleZoomIn}
        >
          <Plus className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={handleZoomOut}
        >
          <Minus className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="w-10 h-10 bg-white shadow-md hover:bg-slate-50"
          onClick={getCurrentLocation}
          disabled={isGettingLocation}
          title="현재 위치로 이동"
        >
          {isGettingLocation ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Locate className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Radius indicator */}
      <div className="absolute top-4 left-4 space-y-2 z-[1000]">
        <div className="bg-white rounded-lg shadow-md p-3">
          <div className="text-sm font-medium text-gray-700 mb-1">검색 반경</div>
          <div className="text-lg font-bold text-primary">{selectedRadius}km 이내</div>
        </div>
      </div>

      {/* Material type legend */}
      <div className="absolute bottom-4 right-4 z-[1000]">
        <div className="bg-white rounded-lg shadow-md p-3 max-w-xs">
          <div className="text-sm font-medium text-gray-700 mb-2">자재 유형</div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center space-x-2">
              <div className="relative w-6 h-6 flex items-center justify-center">
                <div style={{
                  background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
                  width: '16px',
                  height: '20px',
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  border: '2px solid white',
                  boxShadow: '0 2px 6px rgba(139, 92, 246, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px'
                }}>🏗️</div>
              </div>
              <span>토목자재</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative w-6 h-6 flex items-center justify-center">
                <div style={{
                  background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                  width: '16px',
                  height: '20px',
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  border: '2px solid white',
                  boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px'
                }}>🧱</div>
              </div>
              <span>건축자재</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative w-6 h-6 flex items-center justify-center">
                <div style={{
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  width: '16px',
                  height: '20px',
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  border: '2px solid white',
                  boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px'
                }}>🎨</div>
              </div>
              <span>인테리어자재</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative w-6 h-6 flex items-center justify-center">
                <div style={{
                  background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
                  width: '16px',
                  height: '20px',
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  border: '2px solid white',
                  boxShadow: '0 2px 6px rgba(59, 130, 246, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px'
                }}>🌿</div>
              </div>
              <span>조경자재</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative w-6 h-6 flex items-center justify-center">
                <div style={{
                  background: 'linear-gradient(135deg, #9370DB 0%, #7C3AED 100%)',
                  width: '16px',
                  height: '20px',
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  border: '2px solid white',
                  boxShadow: '0 2px 6px rgba(147, 112, 219, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px'
                }}>📦</div>
              </div>
              <span>기타</span>
            </div>
          </div>
        </div>
      </div>

      {/* Current location indicator */}
      {currentLocation && (
        <div className="absolute bottom-4 left-4 z-[1000]">
          <Badge variant="secondary" className="bg-white px-3 py-2 shadow-md">
            <MapPin className="w-3 h-3 mr-1" />
            <span className="text-sm text-slate-600">현재 위치</span>
          </Badge>
        </div>
      )}

      {/* Material popup */}
      {selectedMaterial && (
        <div className="absolute bottom-16 left-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-sm z-[1000]">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-semibold text-slate-800">{selectedMaterial.title}</h4>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0"
              onClick={() => setSelectedMaterial(null)}
            >
              ×
            </Button>
          </div>
          <p className="text-sm text-slate-600 mb-2">{selectedMaterial.description}</p>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">{selectedMaterial.weight}kg • {selectedMaterial.volume}m³</span>
            <span className="text-primary font-medium">+{selectedMaterial.points}P</span>
          </div>
        </div>
      )}

      {/* 상세정보 모달 */}
      <Dialog open={!!detailModalMaterial} onOpenChange={() => setDetailModalMaterial(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" aria-describedby="material-details-description">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              자재 상세정보
            </DialogTitle>
            <div id="material-details-description" className="text-sm text-gray-600">
              선택한 자재의 상세 정보, AI 분석 결과, 환경 영향을 확인할 수 있습니다.
            </div>
          </DialogHeader>
          
          {detailModalMaterial && (
            <div className="space-y-6">
              {/* 기본 정보 */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-gray-900">{detailModalMaterial.title}</h3>
                
                <div className="flex flex-wrap gap-2">
                  <Badge 
                    variant={detailModalMaterial.condition === 'new' ? 'default' : detailModalMaterial.condition === 'used' ? 'secondary' : 'destructive'}
                  >
                    {detailModalMaterial.condition === 'new' ? '새 제품' : detailModalMaterial.condition === 'used' ? '사용감 있음' : '폐자재'}
                  </Badge>
                  <Badge variant="outline">{detailModalMaterial.category}</Badge>
                  {detailModalMaterial.carbonSavings && (
                    <Badge variant="default" className="bg-green-600">
                      🌱 {detailModalMaterial.carbonSavings}kg CO₂ 절약
                    </Badge>
                  )}
                </div>
              </div>

              {/* 위치 정보 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <MapPin className="w-4 h-4" />
                    위치 정보
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">
                    📍 {detailModalMaterial.location?.address || '위치 정보 없음'}
                  </p>
                </CardContent>
              </Card>

              {/* 상세 스펙 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">상세 스펙</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-500">무게</span>
                      <p className="text-base font-semibold">{detailModalMaterial.weight}kg</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">수량</span>
                      <p className="text-base font-semibold">{detailModalMaterial.volume}개</p>
                    </div>
                  </div>
                  
                  {detailModalMaterial.description && (
                    <div>
                      <span className="text-sm font-medium text-gray-500">설명</span>
                      <p className="text-sm text-gray-700 mt-1">{detailModalMaterial.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* AI 분석 결과 */}
              {detailModalMaterial.aiAnalysis && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">AI 분석 결과</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {detailModalMaterial.aiAnalysis.recommendations && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">AI 추천사항</span>
                          <ul className="text-sm text-gray-700 mt-1 space-y-1">
                            {detailModalMaterial.aiAnalysis.recommendations.map((recommendation: string, index: number) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-green-600 mt-0.5">•</span>
                                {recommendation}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {detailModalMaterial.aiAnalysis.environmentalImpact && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">환경 영향</span>
                          <div className="text-sm text-gray-700 mt-1">
                            <p>탄소 절약: {detailModalMaterial.aiAnalysis.environmentalImpact.carbonSavings}kg CO₂</p>
                            <p>폐기물 감소: {detailModalMaterial.aiAnalysis.environmentalImpact.wasteReduction}%</p>
                          </div>
                        </div>
                      )}
                      
                      {detailModalMaterial.aiAnalysis.suggestedUses && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">제안 용도</span>
                          <ul className="text-sm text-gray-700 mt-1 space-y-1">
                            {detailModalMaterial.aiAnalysis.suggestedUses.map((use: string, index: number) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-blue-600 mt-0.5">•</span>
                                {use}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 등록 정보 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">등록 정보</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>등록일: {detailModalMaterial.createdAt ? new Date(detailModalMaterial.createdAt).toLocaleDateString('ko-KR') : '날짜 없음'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 text-center">🌱</span>
                      <span>적립 포인트: {detailModalMaterial.points}P</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 액션 버튼 */}
              <div className="flex gap-3">
                <Button 
                  onClick={() => {
                    onMaterialSelect?.(detailModalMaterial);
                    setDetailModalMaterial(null);
                    toast({
                      title: "나눔 요청",
                      description: `${detailModalMaterial.title}에 대한 나눔 요청을 처리합니다.`,
                    });
                  }}
                  className="flex-1"
                >
                  <HandHeart className="w-4 h-4 mr-2" />
                  나눔 요청하기
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setDetailModalMaterial(null)}
                  className="flex-1"
                >
                  닫기
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
