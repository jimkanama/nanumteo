import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, MapPin, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
  radius: number;
  onRadiusChange?: (radius: number) => void;
  onMaterialSelect?: (material: Material) => void;
}

// Global declarations for Leaflet
declare global {
  interface Window {
    L: any;
    requestMaterial: (materialId: string) => void;
    calculateTransport: (materialId: string) => void;
  }
}

function MapComponent({ 
  materials, 
  radius = 5,
  onRadiusChange,
  onMaterialSelect
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersMapRef = useRef<Map<string, any>>(new Map());
  const radiusCircleRef = useRef<any>(null);
  const currentLocationMarkerRef = useRef<any>(null);
  const [selectedRadius, setSelectedRadius] = useState(radius);
  const [userCurrentLocation, setUserCurrentLocation] = useState<Location | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [requestForm, setRequestForm] = useState({
    message: '',
    requesterLocation: '',
    requestedQuantity: 1
  });
  const [transportCosts, setTransportCosts] = useState<{[key: string]: {distance: number, cost: number}}>({});
  const [routeLines, setRouteLines] = useState<Map<string, any>>(new Map());

  const { user } = useAuth();

  const requestMaterial = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/materials/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to request material');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "요청 완료",
        description: "나눔 요청이 성공적으로 전송되었습니다.",
      });
      setRequestDialogOpen(false);
      setRequestForm({ message: '', requesterLocation: '', requestedQuantity: 1 });
      queryClient.invalidateQueries({ queryKey: ['/api/materials'] });
    },
    onError: (error: any) => {
      toast({
        title: "요청 실패",
        description: error.message || "나눔 요청 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // Get marker style based on material category
  const getMarkerStyle = (category: string) => {
    const styles = {
      '토목자재': { color: '#8b5cf6', bgColor: 'purple-500', icon: '🏗️' },
      '건축자재': { color: '#f59e0b', bgColor: 'amber-500', icon: '🧱' },
      '인테리어자재': { color: '#059669', bgColor: 'emerald-500', icon: '🎨' },
      '조경자재': { color: '#3b82f6', bgColor: 'blue-500', icon: '🌿' },
      '기타': { color: '#7c3aed', bgColor: 'purple-600', icon: '📦' }
    };

    const style = styles[category as keyof typeof styles] || styles['기타'];
    
    return {
      html: `
        <div style="
          width: 32px;
          height: 44px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <!-- Marker body -->
          <div style="
            width: 32px;
            height: 32px;
            background: ${style.color};
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <!-- Icon -->
            <span style="
              font-size: 12px;
              transform: rotate(45deg);
              line-height: 1;
            ">${style.icon}</span>
          </div>
        </div>
      `,
      color: style.color
    };
  };

  // Update radius circle
  const updateRadiusCircle = (location: Location, radiusKm: number) => {
    if (!mapInstanceRef.current || !window.L) return;

    // Remove existing circle
    if (radiusCircleRef.current) {
      mapInstanceRef.current.removeLayer(radiusCircleRef.current);
    }

    // Add new circle
    radiusCircleRef.current = window.L.circle([location.lat, location.lng], {
      radius: radiusKm * 1000, // Convert km to meters
      color: '#3b82f6',
      weight: 2,
      fillColor: '#3b82f6',
      fillOpacity: 0.1
    }).addTo(mapInstanceRef.current);
  };

  // Calculate transport cost based on distance
  const calculateTransportCost = (distanceKm: number) => {
    const baseRate = 5000; // 기본 요금 5,000원
    const perKmRate = 1000; // km당 1,000원
    return baseRate + (distanceKm * perKmRate);
  };

  // Calculate route distance using OpenStreetMap Routing API
  const calculateRouteDistance = async (start: Location, end: Location) => {
    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`
      );
      
      if (!response.ok) {
        throw new Error('Routing API failed');
      }
      
      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const distanceKm = route.distance / 1000; // Convert meters to km
        const geometry = route.geometry;
        
        return {
          distance: distanceKm,
          geometry: geometry,
          duration: route.duration
        };
      }
      
      throw new Error('No route found');
    } catch (error) {
      console.error('Route calculation failed:', error);
      // Fallback to straight-line distance
      const R = 6371;
      const dLat = (end.lat - start.lat) * Math.PI / 180;
      const dLng = (end.lng - start.lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(start.lat * Math.PI / 180) * Math.cos(end.lat * Math.PI / 180) *
                Math.sin(dLng/2) * Math.sin(dLng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      
      return {
        distance: distance * 1.3, // Add 30% for road routing approximation
        geometry: null,
        duration: null
      };
    }
  };

  // Handle transport cost calculation
  const handleCalculateTransport = async (material: Material) => {
    if (!userCurrentLocation || !material.location) {
      toast({
        title: "위치 정보 부족",
        description: "현재 위치와 자재 위치 정보가 필요합니다.",
        variant: "destructive",
      });
      return;
    }

    try {
      const routeData = await calculateRouteDistance(userCurrentLocation, material.location);
      const cost = calculateTransportCost(routeData.distance);
      
      setTransportCosts(prev => ({
        ...prev,
        [material.id]: { distance: routeData.distance, cost }
      }));

      // Update marker popup with new transport info after calculation
      const existingMarker = markersMapRef.current.get(material.id);
      if (existingMarker) {
        // Force update by triggering marker update
        setTimeout(() => {
          updateMarkers();
        }, 100);
      }

      // Draw route line on map
      if (routeData.geometry && window.L && mapInstanceRef.current) {
        // Remove existing route line for this material
        const existingLine = routeLines.get(material.id);
        if (existingLine) {
          mapInstanceRef.current.removeLayer(existingLine);
        }

        // Add new route line with solid thick red line
        const routeLine = window.L.geoJSON(routeData.geometry, {
          style: {
            color: '#dc2626',
            weight: 4,
            opacity: 0.9,
            dashArray: null // Remove dashes for solid line
          }
        }).addTo(mapInstanceRef.current);

        setRouteLines(prev => new Map(prev.set(material.id, routeLine)));
      }

      toast({
        title: "운반비 계산 완료",
        description: `거리: ${routeData.distance.toFixed(1)}km, 예상 운반비: ${cost.toLocaleString()}원`,
      });
    } catch (error) {
      toast({
        title: "운반비 계산 실패",
        description: "운반비 계산 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  // Handle radius change
  const handleRadiusChange = (newRadius: string) => {
    const radiusValue = parseInt(newRadius);
    setSelectedRadius(radiusValue);
    onRadiusChange?.(radiusValue);
    
    // Use user's current location as center
    const locationToUse = userCurrentLocation || { lat: 37.5665, lng: 126.9780 };
    updateRadiusCircle(locationToUse, radiusValue);
    
    // Adjust map view to fit the radius
    if (mapInstanceRef.current && locationToUse) {
      adjustMapViewForRadius(locationToUse, radiusValue);
    }
  };

  // Function to adjust map view to fit radius circle
  const adjustMapViewForRadius = (center: Location, radiusKm: number) => {
    if (!mapInstanceRef.current || !window.L) return;

    // Create a circle to calculate bounds
    const circle = window.L.circle([center.lat, center.lng], {
      radius: radiusKm * 1000 // Convert km to meters
    });

    // Get bounds of the circle and fit the map to show the entire circle
    const bounds = circle.getBounds();
    
    // Add some padding so the circle isn't right at the edge
    const paddedBounds = bounds.pad(0.1); // 10% padding
    
    // Fit the map view to show the entire radius circle
    mapInstanceRef.current.fitBounds(paddedBounds, {
      animate: true,
      duration: 0.5,
      maxZoom: 16 // Don't zoom in too much for small radii
    });
  };

  // Function to add or update current location marker
  const addCurrentLocationMarker = (lat: number, lng: number) => {
    if (!mapInstanceRef.current || !window.L) return;

    // Remove existing current location marker
    if (currentLocationMarkerRef.current) {
      mapInstanceRef.current.removeLayer(currentLocationMarkerRef.current);
    }

    // Create red marker for current location
    const redMarkerHtml = `
      <div style="
        width: 20px;
        height: 20px;
        background: #ef4444;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 8px;
          height: 8px;
          background: white;
          border-radius: 50%;
        "></div>
      </div>
    `;

    const currentLocationIcon = window.L.divIcon({
      html: redMarkerHtml,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      className: 'current-location-marker'
    });

    currentLocationMarkerRef.current = window.L.marker([lat, lng], {
      icon: currentLocationIcon,
      zIndexOffset: 1000 // Ensure it appears above other markers
    }).addTo(mapInstanceRef.current);

    // Add popup to current location marker
    currentLocationMarkerRef.current.bindPopup(`
      <div style="text-align: center; font-family: system-ui;">
        <strong style="color: #ef4444;">현재 위치</strong>
      </div>
    `);
  };

  // Function to get current user location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "위치 서비스 불가",
        description: "브라우저에서 위치 서비스를 지원하지 않습니다.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newLocation = { lat: latitude, lng: longitude };
        
        // Update user's current location state
        setUserCurrentLocation(newLocation);
        
        if (mapInstanceRef.current) {
          updateRadiusCircle(newLocation, selectedRadius);
          addCurrentLocationMarker(latitude, longitude);
          adjustMapViewForRadius(newLocation, selectedRadius);
        }
        toast({
          title: "위치 확인 완료",
          description: "현재 위치로 지도가 이동되었습니다.",
        });
      },
      (error) => {
        let errorMessage = "위치를 가져올 수 없습니다.";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "위치 권한이 거부되었습니다. 브라우저 설정에서 위치 권한을 허용해주세요.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "위치 정보를 사용할 수 없습니다.";
            break;
          case error.TIMEOUT:
            errorMessage = "위치 요청이 시간 초과되었습니다.";
            break;
        }
        toast({
          title: "위치 확인 실패",
          description: errorMessage,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || !window.L || mapInstanceRef.current) return;

    // Default center (Seoul)
    const mapCenter = { lat: 37.5665, lng: 126.9780 };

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
      attribution: '', // Remove attribution
      maxZoom: 19
    }).addTo(mapInstance);

    mapInstanceRef.current = mapInstance;

    // Add initial radius circle with current selected radius
    updateRadiusCircle(mapCenter, selectedRadius);

    // Get user location after map is initialized
    setTimeout(() => {
      getCurrentLocation();
    }, 500);

    return () => {
      // Clean up markers
      markersMapRef.current.forEach((marker) => {
        if (mapInstanceRef.current && marker) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      markersMapRef.current.clear();
      
      // Clean up current location marker
      if (currentLocationMarkerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(currentLocationMarkerRef.current);
        currentLocationMarkerRef.current = null;
      }
      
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
    const locationToUse = userCurrentLocation || defaultCenter;
    updateRadiusCircle(locationToUse, selectedRadius);
  }, [radius, userCurrentLocation, selectedRadius]);

  // Anti-flickering marker state
  const lastUpdateKeyRef = useRef<string>('');
  const isUpdatingRef = useRef<boolean>(false);

  // Stable marker update function with anti-flickering
  const updateMarkers = useCallback(() => {
    if (!mapInstanceRef.current || !window.L || isUpdatingRef.current) return;

    // Calculate distance function
    const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const R = 6371; // Earth's radius in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng/2) * Math.sin(dLng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    // Get reference location (user's current location takes priority)
    const defaultCenter = { lat: 37.5665, lng: 126.9780 }; // Seoul as default
    const referenceLocation = userCurrentLocation || defaultCenter;

    // Get materials within radius
    const visibleMaterials = materials.filter((material) => {
      // Skip materials without location data
      if (!material.location || typeof material.location.lat !== 'number' || typeof material.location.lng !== 'number') {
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

    // Create update key to prevent unnecessary updates
    const currentUpdateKey = JSON.stringify({
      materialIds: visibleMaterials.map(m => m.id).sort(),
      radius: selectedRadius,
      centerKey: `${referenceLocation.lat},${referenceLocation.lng}`
    });

    // Skip update if nothing changed
    if (currentUpdateKey === lastUpdateKeyRef.current) {
      return;
    }

    // Set updating flag to prevent concurrent updates
    isUpdatingRef.current = true;

    // Use setTimeout to batch DOM operations and prevent flickering
    setTimeout(() => {
      try {
        // Get current visible material IDs
        const visibleMaterialIds = new Set(visibleMaterials.map(m => m.id));
        const currentMarkerIds = new Set(markersMapRef.current.keys());

        // Remove markers that are no longer visible
        currentMarkerIds.forEach(materialId => {
          if (!visibleMaterialIds.has(materialId)) {
            const marker = markersMapRef.current.get(materialId);
            if (marker && mapInstanceRef.current) {
              mapInstanceRef.current.removeLayer(marker);
            }
            markersMapRef.current.delete(materialId);
          }
        });

        // Add new markers only for materials that don't already have markers
        for (const material of visibleMaterials) {
          if (!markersMapRef.current.has(material.id)) {
            const markerStyle = getMarkerStyle(material.category);
            
            // Create custom marker with Google Maps style pin design
            const customIcon = window.L.divIcon({
              html: markerStyle.html,
              iconSize: [32, 44],
              iconAnchor: [16, 42],
              className: `custom-material-marker-${material.id}` // Unique class per marker
            });
            
            const marker = window.L.marker([material.location!.lat, material.location!.lng], {
              icon: customIcon
            });

            // Create popup content
            const createdDate = material.createdAt ? new Date(material.createdAt).toLocaleDateString('ko-KR') : '날짜 미상';
            const displayName = material.category === '기타' && material.customMaterialName 
              ? material.customMaterialName 
              : material.name;

            // Get transport cost info for this material
            const transportInfo = transportCosts[material.id];
            const transportButtonText = transportInfo 
              ? `운반비: ${transportInfo.cost.toLocaleString()}원`
              : '운반비 계산';

            const popupContent = `
              <div style="min-width: 280px; max-width: 350px; font-family: system-ui; position: relative; z-index: 9999;">
                <div style="border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 8px;">
                  <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #1f2937;">${displayName}</h3>
                  <div style="margin-top: 4px;">
                    <span style="background: ${markerStyle.color}; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 500;">
                      ${material.category}
                    </span>
                  </div>
                </div>
                <div style="space-y: 4px; font-size: 14px; color: #374151;">
                  <div style="margin-bottom: 4px;">
                    <span style="font-weight: 500;">상태:</span> ${material.condition}
                  </div>
                  <div style="margin-bottom: 4px;">
                    <span style="font-weight: 500;">수량:</span> ${material.quantity}${material.unit}
                  </div>
                  <div style="margin-bottom: 4px;">
                    <span style="font-weight: 500;">탄소 절약:</span> ${typeof material.carbonSavings === 'number' ? material.carbonSavings.toFixed(1) : '0.0'}kg CO₂
                  </div>
                  <div style="margin-bottom: 4px;">
                    <span style="font-weight: 500;">등록일:</span> ${createdDate}
                  </div>
                  ${transportInfo ? `<div style="margin-bottom: 4px; color: #16a34a; font-weight: 500;">
                    거리: ${transportInfo.distance.toFixed(1)}km
                  </div>` : ''}
                </div>
                <div style="margin-top: 12px; display: flex; gap: 8px;">
                  <button 
                    onclick="window.requestMaterial('${material.id}')"
                    style="background: #3b82f6; color: white; border: none; padding: 8px 12px; border-radius: 6px; font-size: 13px; font-weight: 700; cursor: pointer; flex: 1; box-shadow: 0 2px 4px rgba(0,0,0,0.1);"
                    onmouseover="this.style.background='#2563eb'; this.style.transform='translateY(-1px)'"
                    onmouseout="this.style.background='#3b82f6'; this.style.transform='translateY(0)'"
                  >
                    나눔 요청
                  </button>
                  <button 
                    onclick="window.calculateTransport('${material.id}')"
                    style="background: ${transportInfo ? '#059669' : '#16a34a'}; color: white; border: none; padding: 8px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; flex: 1; box-shadow: 0 2px 4px rgba(0,0,0,0.1);"
                    onmouseover="this.style.background='${transportInfo ? '#047857' : '#15803d'}'; this.style.transform='translateY(-1px)'"
                    onmouseout="this.style.background='${transportInfo ? '#059669' : '#16a34a'}'; this.style.transform='translateY(0)'"
                  >
                    ${transportButtonText}
                  </button>
                </div>
              </div>
            `;
            
            marker.bindPopup(popupContent, {
              maxWidth: 350,
              className: 'custom-popup high-z-index'
            });

            // Add marker to map and store it
            marker.addTo(mapInstanceRef.current);
            markersMapRef.current.set(material.id, marker);
          }
        }

        // Update the last update key
        lastUpdateKeyRef.current = currentUpdateKey;

      } finally {
        // Reset updating flag
        isUpdatingRef.current = false;
      }
    }, 10); // Small delay to batch DOM operations

    // Global functions for popup interactions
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
          description: "나눔 요청을 하려면 로그인이 필요합니다. 회원가입을 통해 가입해보세요!",
          variant: "destructive",
        });
        // Redirect to login/register after 2 seconds
        setTimeout(() => {
          window.location.href = '/auth';
        }, 2000);
      }
    };

    window.calculateTransport = (materialId: string) => {
      const material = materials.find(m => m.id === materialId);
      if (material) {
        handleCalculateTransport(material);
      }
    };

  }, [materials, selectedRadius, userCurrentLocation, user]);

  // Use effect with debouncing for marker updates
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateMarkers();
    }, 100); // Debounce marker updates

    return () => clearTimeout(timeoutId);
  }, [updateMarkers]);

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
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="z-[10002]">
              <SelectItem value="5">5km</SelectItem>
              <SelectItem value="10">10km</SelectItem>
              <SelectItem value="20">20km</SelectItem>
              <SelectItem value="30">30km</SelectItem>
              <SelectItem value="50">50km</SelectItem>
              <SelectItem value="100">100km</SelectItem>
              <SelectItem value="200">200km</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Current Location Button */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={getCurrentLocation}
            className="text-sm font-bold"
          >
            <Target className="h-4 w-4 mr-1" />
            현재 위치
          </Button>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Target className="h-4 w-4" />
          {userCurrentLocation ? (
            <span>내 위치 기준</span>
          ) : (
            <span>기본 위치 기준 (서울)</span>
          )}
          {isLoadingLocation && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
        </div>
      </div>

      {/* Map Container */}
      <div className="relative">
        <div 
          ref={mapRef} 
          className="w-full h-96 bg-gray-100 rounded-lg border"
          style={{ minHeight: '400px' }}
        />
        
        {/* Map Legend */}
        <Card className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm z-[9999] shadow-lg">
          <CardContent className="p-3">
            <h4 className="font-medium text-sm mb-2">자재 유형</h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center text-white text-[10px]">🏗️</div>
                <span>토목자재</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center text-white text-[10px]">🧱</div>
                <span>건축자재</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center text-white text-[10px]">🎨</div>
                <span>인테리어자재</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px]">🌿</div>
                <span>조경자재</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-purple-600 rounded-full flex items-center justify-center text-white text-[10px]">📦</div>
                <span>기타</span>
              </div>
            </div>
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
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm">{selectedMaterial.name}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary">{selectedMaterial.category}</Badge>
                  <span className="text-sm text-gray-600">{selectedMaterial.condition}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  수량: {selectedMaterial.quantity}{selectedMaterial.unit}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requested-quantity">요청 수량</Label>
                <Input
                  id="requested-quantity"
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
                <Label htmlFor="requester-location">수령 위치</Label>
                <Input
                  id="requester-location"
                  placeholder="수령 가능한 위치를 입력해주세요"
                  value={requestForm.requesterLocation}
                  onChange={(e) => setRequestForm(prev => ({
                    ...prev,
                    requesterLocation: e.target.value
                  }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="request-message">요청 메시지</Label>
                <Textarea
                  id="request-message"
                  placeholder="나눔 요청 사유나 메시지를 입력해주세요"
                  rows={3}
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
                  onClick={() => setRequestDialogOpen(false)}
                  className="flex-1"
                >
                  취소
                </Button>
                <Button
                  onClick={() => {
                    requestMaterial.mutate({
                      materialId: selectedMaterial.id,
                      requestedQuantity: requestForm.requestedQuantity,
                      requesterLocation: requestForm.requesterLocation,
                      message: requestForm.message
                    });
                  }}
                  disabled={requestMaterial.isPending || !requestForm.requesterLocation.trim()}
                  className="flex-1"
                >
                  {requestMaterial.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      요청 중...
                    </>
                  ) : (
                    '나눔 요청'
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