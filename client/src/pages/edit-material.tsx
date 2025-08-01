import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { ProtectedRoute } from "@/components/protected-route";
import UploadForm from "@/components/upload-form";

export default function EditMaterial() {
  const [location, setLocation] = useLocation();
  
  // Extract material ID from URL query parameters using window.location
  console.log("Edit Material - Current location:", location);
  console.log("Edit Material - Window location:", window.location.href);
  console.log("Edit Material - Window search:", window.location.search);
  
  const urlParams = new URLSearchParams(window.location.search);
  const materialId = urlParams.get('id');
  console.log("Edit Material - Extracted materialId:", materialId);
  
  if (!materialId) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-slate-50">
          <Header />
          <main className="max-w-4xl mx-auto px-4 py-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">잘못된 접근</h2>
              <p className="text-slate-600 mb-4">수정할 자재 ID가 없습니다.</p>
              <Button onClick={() => setLocation("/my-page")}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                마이페이지로 돌아가기
              </Button>
            </div>
          </main>
          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <Header />
        
        <main className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header with back button */}
            <div className="mb-8">
              <Button 
                variant="outline" 
                onClick={() => setLocation("/my-page?tab=materials")}
                className="flex items-center gap-2 mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                자재관리로 돌아가기
              </Button>
              
              <div className="text-center">
                <h1 className="text-3xl font-bold text-slate-800 mb-4">
                  자재 수정하기
                </h1>
                <p className="text-xl text-slate-600">
                  등록된 자재 정보를 수정할 수 있습니다
                </p>
              </div>
            </div>
            
            {/* Reuse the UploadForm component in edit mode */}
            <UploadForm editMaterialId={materialId} />
          </div>
        </main>

        <Footer />
      </div>
    </ProtectedRoute>
  );
}