import Header from "@/components/header";
import Footer from "@/components/footer";
import UploadForm from "@/components/upload-form";
import { ProtectedRoute } from "@/components/protected-route";
import { useLocation } from "wouter";

export default function Upload() {
  const [location] = useLocation();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const editMaterialId = urlParams.get('edit');
  const isEditMode = !!editMaterialId;
  
  console.log("Upload page - location:", location, "editMaterialId:", editMaterialId);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <Header />
        
        <main className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h1 className="text-3xl font-bold text-slate-800 mb-4">
                {isEditMode ? "폐자재 수정하기" : "폐자재 나눔하기"}
              </h1>
              <p className="text-xl text-slate-600">
                {isEditMode 
                  ? "등록된 자재 정보를 수정할 수 있습니다" 
                  : "현장에서 바로 등록하고 환경 보호에 동참하세요"
                }
              </p>
            </div>
            
            <UploadForm editMaterialId={editMaterialId} />
          </div>
        </main>

        <Footer />
      </div>
    </ProtectedRoute>
  );
}
