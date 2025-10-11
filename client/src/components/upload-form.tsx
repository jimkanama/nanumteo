import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Camera, Upload, X, MapPin, Loader2 } from "lucide-react";
import { insertMaterialSchema } from "@shared/schema";
import { calculateCarbonSavings } from "@/lib/carbon-calculator";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";


const materialCategories = [
  { value: "토목자재", label: "토목자재" },
  { value: "건축자재", label: "건축자재" },
  { value: "인테리어자재", label: "인테리어자재" },
  { value: "조경자재", label: "조경자재" },
  { value: "기타", label: "기타" },
];

const formSchema = insertMaterialSchema.extend({
  materialName: z.string().min(1, "품명을 입력해주세요"),
  specifications: z.string().min(1, "규격을 입력해주세요"),
  quantity: z.string().min(1, "수량을 입력해주세요"),
  estimatedWeight: z.string().min(1, "예상무게를 입력해주세요"),
  weight: z.preprocess(
    (val) => val === "" || val === undefined ? undefined : Number(val),
    z.number().optional()
  ),
  volume: z.preprocess(
    (val) => val === "" || val === undefined ? undefined : Number(val),
    z.number().optional()
  ),
  images: z.array(z.string()).optional(),
  customCategory: z.string().optional(),
}).omit({
  carbonSavings: true,
  points: true,
  userId: true,
});

type FormData = z.infer<typeof formSchema>;

interface UploadFormProps {
  editMaterialId?: string | null;
}

export default function UploadForm({ editMaterialId }: UploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  // Component state
  const [carbonPreview, setCarbonPreview] = useState({ carbonSavings: 0, points: 0 });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedCondition, setSelectedCondition] = useState("new");
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(null);
  const [locationMap, setLocationMap] = useState<any>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      materialName: "",
      description: "",
      category: "",
      condition: "new",
      specifications: "",
      quantity: undefined,
      estimatedWeight: undefined,
      weight: undefined,
      volume: undefined,
      location: {
        lat: 37.5665,
        lng: 126.9780,
        address: "",
      },
      images: [],
      customCategory: "",
    },
  });

  // Real-time carbon calculation function
  const updateCarbonPreview = useCallback(() => {
    const formValues = form.getValues();
    const category = formValues.category;
    const estimatedWeight = parseFloat(formValues.estimatedWeight?.toString() || "0");
    const condition = formValues.condition || "new";
    
    if (category && estimatedWeight > 0) {
      const finalCategory = category === "기타" ? formValues.customCategory || "기타" : category;
      const preview = calculateCarbonSavings(finalCategory, estimatedWeight, condition);
      setCarbonPreview(preview);
    } else {
      setCarbonPreview({ carbonSavings: 0, points: 0 });
    }
  }, [form]);

  // Initialize and update location preview map
  useEffect(() => {
    const initLocationMap = () => {
      if (window.L && !locationMap) {
        const mapContainer = document.getElementById('location-preview-map');
        if (mapContainer && mapContainer.children.length === 0) {
          const map = window.L.map('location-preview-map', {
            zoomControl: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
            boxZoom: false,
            keyboard: false,
            dragging: false,
            touchZoom: false,
          }).setView([37.5665, 126.9780], 13);

          window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          setLocationMap(map);
        }
      }
    };

    // Load Leaflet if not already loaded
    if (!window.L) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = initLocationMap;
      document.head.appendChild(script);
    } else {
      initLocationMap();
    }
  }, [locationMap]);

  // Update map when location changes
  useEffect(() => {
    const location = form.watch("location");
    if (locationMap && location?.lat && location?.lng) {
      locationMap.setView([location.lat, location.lng], 15);
      
      // Clear existing markers
      locationMap.eachLayer((layer: any) => {
        if (layer instanceof window.L.Marker) {
          locationMap.removeLayer(layer);
        }
      });

      // Add new marker
      const marker = window.L.marker([location.lat, location.lng]).addTo(locationMap);
      if (location.address) {
        marker.bindPopup(location.address).openPopup();
      }
    }
  }, [locationMap, form.watch("location")]);

  // Enhanced image compression function
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions (max 600px for better compression)
        const maxSize = 600;
        let { width, height } = img;
        
        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw with white background and compress
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        
        // Progressive compression for optimal size
        let quality = 0.8;
        let compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        
        // Reduce quality if file is still too large (target: under 400KB per image)
        while (compressedDataUrl.length > 400000 && quality > 0.3) {
          quality -= 0.1;
          compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        
        console.log(`Image compressed: ${(file.size / 1024).toFixed(1)}KB → ${(compressedDataUrl.length * 0.75 / 1024).toFixed(1)}KB`);
        resolve(compressedDataUrl);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  // Load material data for editing
  const { data: editMaterial, isLoading: editLoading, error: editError } = useQuery<any>({
    queryKey: ["/api/materials", editMaterialId],
    queryFn: async () => {
      console.log("Fetching material for edit:", editMaterialId);
      const response = await fetch(`/api/materials/${editMaterialId}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch material: ${response.status}`);
      }
      const result = await response.json();
      console.log("Edit material fetched:", result);
      return result;
    },
    enabled: !!editMaterialId,
    retry: 1,
  });

  // Show loading state for edit mode
  useEffect(() => {
    if (editMaterialId && editLoading) {
      console.log("Loading edit material...");
    }
    if (editError) {
      console.error("Edit material error:", editError);
      toast({
        title: "자료 로딩 오류",
        description: "자료 정보를 불러오는데 실패했습니다.",
        variant: "destructive",
      });
    }
  }, [editMaterialId, editLoading, editError, toast]);

  // Initialize form with edit data
  useEffect(() => {
    if (editMaterial && Object.keys(editMaterial).length > 0 && !editLoading) {
      console.log("Loading edit material data:", editMaterial); // Debug log
      
      const customCat = !["토목자재", "건축자재", "인테리어자재", "조경자재"].includes(editMaterial.category || "");
      
      const formData = {
        title: editMaterial.title || "",
        materialName: editMaterial.materialName || editMaterial.title || "",
        description: editMaterial.description || "",
        category: customCat ? "기타" : (editMaterial.category || ""),
        customCategory: customCat ? editMaterial.category : "",
        condition: editMaterial.condition || "new",
        specifications: editMaterial.specifications || "",
        quantity: editMaterial.quantity?.toString() || "",
        estimatedWeight: editMaterial.estimatedWeight?.toString() || editMaterial.weight?.toString() || "",
        weight: parseFloat(editMaterial.weight?.toString()) || 0,
        volume: parseFloat(editMaterial.volume?.toString()) || 0,
        location: editMaterial.location || { lat: 37.5665, lng: 126.9780, address: "" },
        images: editMaterial.images || [],
      };
      
      console.log("Setting form data:", formData); // Debug log
      
      form.reset(formData);
      
      setSelectedCategory(customCat ? "기타" : (editMaterial.category || ""));
      setSelectedCondition(editMaterial.condition || "new");
      setUploadedImages(editMaterial.images || []);
      
      // Calculate carbon preview
      const weightForCalculation = parseFloat(editMaterial.estimatedWeight?.toString()) || parseFloat(editMaterial.weight?.toString()) || 0;
      const categoryForCalculation = editMaterial.category || "";
      const conditionForCalculation = editMaterial.condition || "new";
      
      if (categoryForCalculation && weightForCalculation > 0) {
        const preview = calculateCarbonSavings(categoryForCalculation, weightForCalculation, conditionForCalculation);
        setCarbonPreview(preview);
      }
      
      toast({
        title: "자료 로딩 완료",
        description: "기존 자료 정보를 불러왔습니다.",
      });
    }
  }, [editMaterial, editLoading, form, toast]);

  const createMaterialMutation = useMutation({
    mutationFn: (data: FormData) => {
      const method = editMaterialId ? "PUT" : "POST";
      const url = editMaterialId ? `/api/materials/${editMaterialId}` : "/api/materials";
      return apiRequest(method, url, data);
    },
    onSuccess: () => {
      const isEdit = !!editMaterialId;
      toast({
        title: isEdit ? "자재 수정 완료" : "나눔 등록 완료",
        description: isEdit 
          ? "자재 정보가 성공적으로 수정되었습니다. 마이페이지로 이동합니다."
          : "폐자재가 성공적으로 등록되었습니다. 마이페이지로 이동합니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/materials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/materials"] });
      
      if (!editMaterialId) {
        form.reset({
          title: "",
          materialName: "",
          description: "",
          category: "",
          condition: "new",
          specifications: "",
          quantity: "",
          estimatedWeight: "",
          weight: undefined,
          volume: undefined,
          location: {
            lat: 37.5665,
            lng: 126.9780,
            address: "",
          },
          images: [],
          customCategory: "",
        });
        setUploadedImages([]);
        setCarbonPreview({ carbonSavings: 0, points: 0 });
        setSelectedCategory("");
        setSelectedCondition("new");
      }
      
      // Navigate to my-page materials tab after successful operation
      setTimeout(() => {
        setLocation("/my-page?tab=materials");
      }, 2000);
    },
    onError: (error: any) => {
      const isEdit = !!editMaterialId;
      toast({
        title: isEdit ? "수정 실패" : "등록 실패",
        description: error.message || (isEdit ? "자재 수정 중 오류가 발생했습니다." : "폐자재 등록 중 오류가 발생했습니다."),
        variant: "destructive",
      });
    },
  });

  const watchedValues = form.watch(["category", "estimatedWeight", "condition"]);

  // Update carbon preview when form values change
  useEffect(() => {
    const [category, estimatedWeight, condition] = watchedValues;
    if (category && estimatedWeight && Number(estimatedWeight) > 0 && condition) {
      const preview = calculateCarbonSavings(category, Number(estimatedWeight), condition);
      setCarbonPreview(preview);
    }
  }, [watchedValues]);

  const performAIAnalysis = async (file: File) => {
    try {
      const compressedDataUrl = await compressImage(file);
      const base64Data = compressedDataUrl.includes('base64,') 
        ? compressedDataUrl.split('base64,')[1] 
        : compressedDataUrl;
      
      const response: any = await apiRequest("POST", "/api/materials/analyze", {
        imageBase64: base64Data
      });
      
      console.log("AI 분석 응답:", response);
      setAiAnalysisResult(response);
      console.log("AI 분석 결과 저장 완료");
      
      toast({
        title: "AI 분석 완료",
        description: `${response.materialType || '자재'} 분석 완료 - 상태: ${response.conditionScore}/10, 재활용: ${response.recyclingPotential}/10`,
      });
    } catch (error) {
      console.error("AI 분석 오류:", error);
      toast({
        title: "AI 분석 실패",
        description: "이미지 분석 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = async (files: FileList | null, isCamera: boolean = false) => {
    if (!files) return;

    const newFiles = Array.from(files);
    const totalFiles = imageFiles.length + newFiles.length;

    if (totalFiles > 3) {
      toast({
        title: "파일 개수 초과",
        description: "최대 3장까지 등록 가능합니다.",
        variant: "destructive",
      });
      return;
    }

    // Check total file size (10MB limit)
    const totalSize = [...imageFiles, ...newFiles].reduce((sum, file) => sum + file.size, 0);
    if (totalSize > 10 * 1024 * 1024) {
      toast({
        title: "파일 크기 초과",
        description: "총 파일 크기가 10MB를 초과할 수 없습니다.",
        variant: "destructive",
      });
      return;
    }

    for (const file of newFiles) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "파일 크기 초과",
          description: "각 파일은 5MB 이하여야 합니다.",
          variant: "destructive",
        });
        continue;
      }

      if (file.type.startsWith("image/")) {
        try {
          // Compress image before storing
          const compressedDataUrl = await compressImage(file);
          setUploadedImages(prev => [...prev, compressedDataUrl]);
          setImageFiles(prev => [...prev, file]);
        } catch (error) {
          toast({
            title: "이미지 처리 오류",
            description: "이미지를 처리하는 중 오류가 발생했습니다.",
            variant: "destructive",
          });
        }
      }
    }
  };

  const removeImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCameraCapture = () => {
    cameraInputRef.current?.click();
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Geocoding function to convert address to coordinates
  const geocodeAddress = async (address: string) => {
    try {
      // Using Nominatim (OpenStreetMap) geocoding service - free and no API key required
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&countrycodes=kr&limit=1`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding request failed');
      }
      
      const data = await response.json();
      
      if (data && data.length > 0) {
        const result = data[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        
        form.setValue("location", {
          lat: lat,
          lng: lng,
          address: address,
        });
        
        toast({
          title: "위치 설정 완료",
          description: "입력하신 주소의 위치가 지도에 표시되었습니다.",
        });
        
        return { lat, lng };
      } else {
        throw new Error('No results found');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      toast({
        title: "주소 검색 실패",
        description: "입력하신 주소를 찾을 수 없습니다. 더 구체적인 주소를 입력해주세요.",
        variant: "destructive",
      });
      return null;
    }
  };

  // Reverse geocoding function to convert coordinates to address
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
        // Extract meaningful address parts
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

  const handleLocationSelect = () => {
    if ("geolocation" in navigator) {
      setIsLoadingLocation(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          // Try to get real address via reverse geocoding
          const realAddress = await reverseGeocodeCoordinates(latitude, longitude);
          
          form.setValue("location", {
            lat: latitude,
            lng: longitude,
            address: realAddress || `위도 ${latitude.toFixed(4)}, 경도 ${longitude.toFixed(4)}`,
          });
          
          setIsLoadingLocation(false);
          
          toast({
            title: "위치 설정 완료",
            description: realAddress ? "현재 위치의 주소를 찾았습니다." : "현재 위치가 설정되었습니다.",
          });
        },
        (error) => {
          setIsLoadingLocation(false);
          toast({
            title: "위치 설정 실패",
            description: "위치 정보를 가져올 수 없습니다.",
            variant: "destructive",
          });
        }
      );
    }
  };

  // Handle address input with debounced geocoding
  const handleAddressInput = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      
      return (address: string) => {
        clearTimeout(timeoutId);
        
        if (address.trim().length > 5) { // Only geocode if address is longer than 5 characters
          timeoutId = setTimeout(() => {
            geocodeAddress(address.trim());
          }, 1000); // Wait 1 second after user stops typing
        }
      };
    })(),
    [form, toast]
  );

  const onSubmit = (data: FormData) => {
    if (!user?.id) {
      toast({
        title: "로그인 필요",
        description: "폐자재를 등록하려면 로그인이 필요합니다.",
        variant: "destructive",
      });
      return;
    }

    // Use estimatedWeight for carbon calculation - extract number from string
    const weightForCalculation = parseFloat(data.estimatedWeight.replace(/[^0-9.]/g, '')) || 1;
    
    const { carbonSavings, points } = calculateCarbonSavings(
      data.category,
      weightForCalculation,
      data.condition
    );

    // Use custom category if "기타" is selected and customCategory is provided
    const finalCategory = data.category === "기타" && data.customCategory 
      ? data.customCategory 
      : data.category;
    
    console.log("현재 aiAnalysisResult 값:", aiAnalysisResult);
    
    const materialData = {
      ...data,
      category: finalCategory, // Use final category (either selected or custom)
      title: data.materialName ? `${data.materialName}` : `${finalCategory} 자재`, // Use materialName as title
      materialName: data.materialName || "",
      images: uploadedImages,
      carbonSavings: carbonSavings.toString(), // Convert to string for database
      points,
      userId: user.id, // Add current user ID
      specifications: data.specifications || "",
      quantity: data.quantity || "", // Keep as string
      estimatedWeight: data.estimatedWeight || "", // Keep as string
      weight: (parseFloat(data.estimatedWeight.replace(/[^0-9.]/g, '')) || 0).toString(), // Extract number from string and convert to string
      volume: (parseFloat(data.quantity.replace(/[^0-9.]/g, '')) || 1).toString(), // Extract number from string and convert to string
      aiAnalysis: aiAnalysisResult || null, // Include AI analysis if available, otherwise null
    };
    
    // Remove customCategory from submission data as it's not part of the database schema
    delete (materialData as any).customCategory;

    console.log("자재 등록 데이터 (aiAnalysis 포함):", materialData); // Debug log
    createMaterialMutation.mutate(materialData as any);
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardContent className="p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Image Upload Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4">자재 사진 등록</h3>
            <div className="space-y-4">
              {/* Camera Interface */}
              <div
                className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:border-primary transition-colors cursor-pointer"
                onClick={handleCameraCapture}
              >
                <Camera className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">사진 촬영하기</p>
                <p className="text-sm text-slate-500">최대 3장까지 등록 가능</p>
              </div>

              <div className="text-center text-slate-500">또는</div>

              {/* File Upload */}
              <div
                className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:border-primary transition-colors cursor-pointer"
                onClick={handleFileSelect}
              >
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">파일 업로드</p>
                <p className="text-sm text-slate-500">최대 3장까지 등록 가능 (총 10MB를 초과할 수 없습니다)</p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*"
                multiple
                onChange={(e) => handleFileUpload(e.target.files)}
              />
              <input
                ref={cameraInputRef}
                type="file"
                className="hidden"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileUpload(e.target.files, true)}
              />

              {/* Preview thumbnails */}
              {uploadedImages.length > 0 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {uploadedImages.map((image, index) => (
                      <div key={index} className="relative bg-slate-100 rounded-lg overflow-hidden h-20">
                        <img src={image} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                        <Button
                          size="sm"
                          variant="destructive"
                          className="absolute top-1 right-1 w-5 h-5 p-0"
                          onClick={() => removeImage(index)}
                          data-testid={`button-remove-image-${index}`}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  
                  {/* AI Analysis Button */}
                  <Button
                    type="button"
                    onClick={() => performAIAnalysis(imageFiles[0])}
                    disabled={imageFiles.length === 0}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                    data-testid="button-ai-analysis"
                  >
                    🤖 AI 자동분석
                  </Button>
                </div>
              )}

              {/* AI Analysis Result */}
              {aiAnalysisResult && (
                <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg" data-testid="card-ai-analysis">
                  <h4 className="font-semibold text-green-800 dark:text-green-200 mb-3">🤖 AI 분석 정보</h4>
                  
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">자재 종류</p>
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100" data-testid="text-material-type">{aiAnalysisResult.materialType}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">예상 수량</p>
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100" data-testid="text-estimated-quantity">{aiAnalysisResult.estimatedQuantity}개</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">예상 무게</p>
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100" data-testid="text-estimated-weight">{aiAnalysisResult.estimatedWeight}kg</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">상태 점수</p>
                        <p className="text-base text-slate-900 dark:text-slate-100" data-testid="text-condition-score">{aiAnalysisResult.conditionScore}/10</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">재활용 가능성</p>
                        <p className="text-base text-slate-900 dark:text-slate-100" data-testid="text-recycling-potential">{aiAnalysisResult.recyclingPotential}/10</p>
                      </div>
                    </div>
                    
                    {aiAnalysisResult.recommendations && aiAnalysisResult.recommendations.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">재활용 제안</p>
                        <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                          {aiAnalysisResult.recommendations.slice(0, 3).map((rec: string, idx: number) => (
                            <li key={idx} className="flex items-start" data-testid={`text-recommendation-${idx}`}>
                              <span className="mr-1">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {aiAnalysisResult.suggestedUses && aiAnalysisResult.suggestedUses.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">제안된 용도</p>
                        <div className="flex flex-wrap gap-1">
                          {aiAnalysisResult.suggestedUses.map((use: string, idx: number) => (
                            <span key={idx} className="text-xs bg-green-100 dark:bg-green-800 text-green-800 dark:text-green-200 px-2 py-1 rounded" data-testid={`tag-suggested-use-${idx}`}>
                              {use}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Material Information Form */}
          <div>
            <h3 className="text-lg font-semibold mb-4">자재 정보 입력</h3>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

              <div>
                <Label htmlFor="category">자재 종류 *</Label>
                <Select value={selectedCategory} onValueChange={(value) => {
                  form.setValue("category", value);
                  setSelectedCategory(value);
                  updateCarbonPreview();
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="선택해주세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {materialCategories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.category && (
                  <p className="text-sm text-red-500">{form.formState.errors.category.message}</p>
                )}
              </div>
              
              <div>
                <Label htmlFor="materialName">품명 *</Label>
                <Input
                  id="materialName"
                  placeholder="자재명을 입력해주세요 (예: H빔, 각파이프, 내화벽돌, 타일 등)"
                  {...form.register("materialName")}
                />
                {form.formState.errors.materialName && (
                  <p className="text-sm text-red-500">{form.formState.errors.materialName.message}</p>
                )}
              </div>

              {/* Custom category input when "기타" is selected */}
              {selectedCategory === "기타" && (
                <div>
                  <Label htmlFor="customCategory">구체적인 자재명 *</Label>
                  <Input
                    id="customCategory"
                    placeholder="구체적인 자재명을 입력해주세요 (예: 도배지, 페인트, 전선 등)"
                    {...form.register("customCategory", {
                      onChange: () => {
                        setTimeout(updateCarbonPreview, 100);
                      }
                    })}
                  />
                  {form.formState.errors.customCategory && (
                    <p className="text-sm text-red-500">{form.formState.errors.customCategory.message}</p>
                  )}
                </div>
              )}

              <div>
                <Label htmlFor="specifications">규격 *</Label>
                <Input
                  id="specifications"
                  placeholder="예: 가로2m*세로1m*높이0.5m, 대형, 소형 등"
                  {...form.register("specifications", {
                    onChange: () => {
                      setTimeout(updateCarbonPreview, 100);
                    }
                  })}
                />
                {form.formState.errors.specifications && (
                  <p className="text-sm text-red-500">{form.formState.errors.specifications.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quantity">수량 *</Label>
                  <Input
                    id="quantity"
                    placeholder="예: 10개"
                    {...form.register("quantity", {
                      onChange: () => {
                        setTimeout(updateCarbonPreview, 100);
                      }
                    })}
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-sm text-red-500">{form.formState.errors.quantity.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="estimatedWeight">예상무게 *</Label>
                  <Input
                    id="estimatedWeight"
                    placeholder="예: 100kg"
                    {...form.register("estimatedWeight", {
                      onChange: () => {
                        setTimeout(updateCarbonPreview, 100);
                      }
                    })}
                  />
                  {form.formState.errors.estimatedWeight && (
                    <p className="text-sm text-red-500">{form.formState.errors.estimatedWeight.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label>자재 상태 *</Label>
                <RadioGroup
                  defaultValue="new"
                  onValueChange={(value) => {
                    form.setValue("condition", value);
                    setSelectedCondition(value);
                    updateCarbonPreview();
                  }}
                  className="grid grid-cols-3 gap-3 mt-3"
                >
                  <div 
                    className={`flex items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                      selectedCondition === "new" 
                        ? "border-green-500 bg-green-50 text-green-700 shadow-md" 
                        : "border-gray-200 bg-white hover:border-green-300 hover:bg-green-25"
                    }`}
                    onClick={() => {
                      form.setValue("condition", "new");
                      setSelectedCondition("new");
                      updateCarbonPreview();
                    }}
                  >
                    <RadioGroupItem value="new" id="new" className="sr-only" />
                    <div className="text-center">
                      <div className="text-lg font-bold">새 제품</div>
                      <div className="text-xs text-gray-500 mt-1">미사용 상태</div>
                    </div>
                  </div>
                  <div 
                    className={`flex items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                      selectedCondition === "used" 
                        ? "border-yellow-500 bg-yellow-50 text-yellow-700 shadow-md" 
                        : "border-gray-200 bg-white hover:border-yellow-300 hover:bg-yellow-25"
                    }`}
                    onClick={() => {
                      form.setValue("condition", "used");
                      setSelectedCondition("used");
                      updateCarbonPreview();
                    }}
                  >
                    <RadioGroupItem value="used" id="used" className="sr-only" />
                    <div className="text-center">
                      <div className="text-lg font-bold">사용감 있음</div>
                      <div className="text-xs text-gray-500 mt-1">약간의 사용흔적</div>
                    </div>
                  </div>
                  <div 
                    className={`flex items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                      selectedCondition === "waste" 
                        ? "border-orange-500 bg-orange-50 text-orange-700 shadow-md" 
                        : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-25"
                    }`}
                    onClick={() => {
                      form.setValue("condition", "waste");
                      setSelectedCondition("waste");
                      updateCarbonPreview();
                    }}
                  >
                    <RadioGroupItem value="waste" id="waste" className="sr-only" />
                    <div className="text-center">
                      <div className="text-lg font-bold">폐자재</div>
                      <div className="text-xs text-gray-500 mt-1">재활용 가능</div>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              <div>
                <Label htmlFor="description">추가 설명</Label>
                <Textarea
                  id="description"
                  rows={3}
                  placeholder="자재의 상태나 특이사항을 자세히 설명해주세요"
                  {...form.register("description")}
                />
              </div>

              <div>
                <Label htmlFor="location-address">현장 위치</Label>
                <div className="flex space-x-2 mt-2">
                  <Input
                    id="location-address"
                    placeholder="예: 서울시 강남구 테헤란로 123"
                    {...form.register("location.address", {
                      onChange: (e) => {
                        handleAddressInput(e.target.value);
                      }
                    })}
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" onClick={handleLocationSelect} disabled={isLoadingLocation}>
                    {isLoadingLocation ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MapPin className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  입력란에 주소를 직접 입력하면 자동으로 지도에 위치가 표시됩니다. 또는 마커를 눌러 현재 위치를 바로 등록할 수 있습니다.
                </p>
                
                {/* Location Preview Map */}
                <div className="mt-4 h-48 border rounded-lg overflow-hidden bg-slate-100 relative">
                  <div id="location-preview-map" className="w-full h-full"></div>
                  {!form.watch("location.lat") && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
                      <div className="text-center text-slate-500">
                        <MapPin className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-sm">주소를 입력하거나 현재 위치를 선택하면<br />여기에 지도가 표시됩니다</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>



              {/* Carbon Impact Preview - Enhanced */}
              <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 p-6 rounded-lg shadow-sm">
                <h4 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4zM18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" />
                  </svg>
                  환경 기여 예상치
                </h4>
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="text-sm text-green-700 font-medium mb-1">예상 탄소절감량</div>
                    <div className="text-2xl font-bold text-green-800">
                      {carbonPreview.carbonSavings > 0 ? `+${carbonPreview.carbonSavings}` : "0"}
                      <span className="text-sm font-normal ml-1">kg CO²</span>
                    </div>
                    <div className="text-xs text-green-600 mt-1">
                      {carbonPreview.carbonSavings > 0 && `나무 ${Math.round(carbonPreview.carbonSavings / 22)}그루 심기 효과`}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-blue-700 font-medium mb-1">적립 포인트</div>
                    <div className="text-2xl font-bold text-blue-800">
                      {carbonPreview.points > 0 ? `+${carbonPreview.points}` : "0"}
                      <span className="text-sm font-normal ml-1">P</span>
                    </div>
                    <div className="text-xs text-blue-600 mt-1">
                      {carbonPreview.points > 0 && "포인트샵에서 사용 가능"}
                    </div>
                  </div>
                </div>
                {carbonPreview.carbonSavings === 0 && (
                  <div className="text-center mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                      자재 종류와 규격을 입력하시면 예상 환경 기여도를 확인할 수 있습니다
                    </p>
                  </div>
                )}
              </div>

              {editMaterialId ? (
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 font-bold"
                    onClick={() => setLocation("/my-page")}
                    disabled={createMaterialMutation.isPending}
                  >
                    취소
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-primary text-white hover:bg-green-600 font-bold"
                    disabled={createMaterialMutation.isPending || editLoading}
                    onClick={() => {
                      // Debug form errors
                      const errors = form.formState.errors;
                      if (Object.keys(errors).length > 0) {
                        console.log("Form validation errors:", errors);
                        toast({
                          title: "입력 확인 필요",
                          description: "필수 항목을 모두 입력해주세요.",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    {createMaterialMutation.isPending ? "수정 중..." : "수정 완료"}
                  </Button>
                </div>
              ) : (
                <Button
                  type="submit"
                  className="w-full bg-primary text-white hover:bg-green-600 font-bold"
                  disabled={createMaterialMutation.isPending}
                  onClick={() => {
                    // Debug form errors
                    const errors = form.formState.errors;
                    if (Object.keys(errors).length > 0) {
                      console.log("Form validation errors:", errors);
                      toast({
                        title: "입력 확인 필요",
                        description: "필수 항목을 모두 입력해주세요.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  {createMaterialMutation.isPending ? "등록 중..." : "나눔 등록하기"}
                </Button>
              )}
              
              {/* Display form errors for debugging */}
              {Object.keys(form.formState.errors).length > 0 && (
                <div className="bg-red-50 p-4 rounded-lg">
                  <h4 className="text-red-800 font-medium mb-2">입력 오류:</h4>
                  <ul className="text-red-700 text-sm space-y-1">
                    {Object.entries(form.formState.errors).map(([key, error]) => (
                      <li key={key}>
                        {key}: {error?.message || "필수 항목입니다"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
