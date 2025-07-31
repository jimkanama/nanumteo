import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Home, LogIn } from "lucide-react";

export default function RegisterSuccess() {
  return (
    <div className="container max-w-md mx-auto py-16">
      <Card className="text-center">
        <CardHeader>
          <div className="mx-auto mb-4 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-green-700">회원가입 완료!</CardTitle>
          <CardDescription className="text-lg">
            나눔터에 성공적으로 가입하셨습니다.
            <br />
            이제 건설 폐자재 나눔에 참여하실 수 있습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 p-4 rounded-lg">
            <h3 className="font-semibold text-green-800 mb-2">다음 단계:</h3>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• 로그인하여 개인 대시보드 확인</li>
              <li>• 폐자재 등록 또는 찾기</li>
              <li>• 탄소 포인트 적립 시작</li>
            </ul>
          </div>
          
          <div className="grid grid-cols-1 gap-3 pt-4">
            <Link href="/login">
              <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                <LogIn className="mr-2 h-4 w-4" />
                로그인하기
              </Button>
            </Link>
            
            <Link href="/">
              <Button variant="outline" className="w-full">
                <Home className="mr-2 h-4 w-4" />
                홈 화면으로 가기
              </Button>
            </Link>
          </div>
          
          <div className="pt-4 border-t">
            <p className="text-sm text-gray-600">
              로그인 정보를 잊으셨나요?{" "}
              <Link href="/register" className="text-green-600 hover:underline">
                다시 가입하기
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}