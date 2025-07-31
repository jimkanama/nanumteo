import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { userRegistrationSchema, type UserRegistration } from "@shared/schema";
import { MapPin, Loader2, Mail, Check, ArrowLeft, AlertCircle } from "lucide-react";

export default function Register() {
  const [, setLocation] = useLocation();
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [emailVerificationCode, setEmailVerificationCode] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [checkingField, setCheckingField] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<UserRegistration>({
    resolver: zodResolver(userRegistrationSchema),
    defaultValues: {
      email: "",
      nickname: "",
      password: "",
      confirmPassword: "",
      phone: "",
      address: "",
      userType: "beneficiary",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: UserRegistration) => {
      return await apiRequest("POST", "/api/auth/register", data);
    },
    onSuccess: () => {
      setLocation("/register-success");
    },
    onError: (error: any) => {
      toast({
        title: "회원가입 실패",
        description: error.message || "회원가입 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const getCurrentLocation = () => {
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
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          // Reverse geocoding to get address
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=ko`
          );
          const data = await response.json();
          const address = data.display_name || `위도: ${latitude}, 경도: ${longitude}`;
          
          form.setValue("address", address);
          form.setValue("location", { lat: latitude, lng: longitude });
          
          toast({
            title: "현재 위치 확인",
            description: "현재 위치가 주소로 설정되었습니다.",
          });
        } catch (error) {
          const address = `위도: ${latitude}, 경도: ${longitude}`;
          form.setValue("address", address);
          form.setValue("location", { lat: latitude, lng: longitude });
          
          toast({
            title: "위치 확인",
            description: "위치 좌표가 설정되었습니다.",
          });
        }
        
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        let errorMessage = "위치를 가져올 수 없습니다.";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "위치 접근 권한이 거부되었습니다.";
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
      }
    );
  };

  const sendVerificationCode = async () => {
    const email = form.getValues("email");
    if (!email) {
      toast({
        title: "이메일 입력 필요",
        description: "이메일을 먼저 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingCode(true);
    try {
      const response = await apiRequest("POST", "/api/auth/send-verification", { email });
      const data = await response.json();
      toast({
        title: "인증번호 발송",
        description: "입력하신 이메일로 인증번호를 발송했습니다.",
      });
      // For development - show the code in console
      if (data.code) {
        console.log("개발용 인증번호:", data.code);
        toast({
          title: "개발용 인증번호",
          description: `인증번호: ${data.code}`,
        });
      }
    } catch (error: any) {
      toast({
        title: "인증번호 발송 실패",
        description: error.message || "인증번호 발송에 실패했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsSendingCode(false);
    }
  };

  const verifyCode = async () => {
    const email = form.getValues("email");
    if (!email || !emailVerificationCode) {
      toast({
        title: "정보 입력 필요",
        description: "이메일과 인증번호를 모두 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    setIsVerifyingCode(true);
    try {
      await apiRequest("POST", "/api/auth/verify-email", { 
        email, 
        code: emailVerificationCode 
      });
      setIsEmailVerified(true);
      toast({
        title: "이메일 인증 완료",
        description: "이메일 인증이 완료되었습니다.",
      });
    } catch (error: any) {
      toast({
        title: "인증 실패",
        description: error.message || "인증 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const checkDuplicate = async (field: "email" | "nickname" | "phone") => {
    const value = form.getValues(field);
    if (!value?.trim()) {
      toast({
        title: "입력 오류",
        description: `${field === "email" ? "이메일" : field === "nickname" ? "닉네임" : "전화번호"}을(를) 입력해주세요.`,
        variant: "destructive",
      });
      return;
    }

    setCheckingField(field);
    try {
      const response = await apiRequest("POST", `/api/auth/check-${field}`, { 
        [field]: value 
      });
      const data = await response.json();
      
      if (data.isAvailable) {
        toast({
          title: "사용 가능",
          description: `사용 가능한 ${field === "email" ? "이메일" : field === "nickname" ? "닉네임" : "전화번호"}입니다.`,
        });
      } else {
        toast({
          title: "중복됨",
          description: `이미 사용 중인 ${field === "email" ? "이메일" : field === "nickname" ? "닉네임" : "전화번호"}입니다.`,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "확인 실패",
        description: error.message || "중복 확인 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setCheckingField(null);
    }
  };

  const onSubmit = (data: UserRegistration) => {
    if (!isEmailVerified) {
      toast({
        title: "이메일 인증 필요",
        description: "이메일 인증을 완료해주세요.",
        variant: "destructive",
      });
      return;
    }
    registerMutation.mutate(data);
  };

  return (
    <div className="container max-w-md mx-auto py-8">
      <div className="mb-4">
        <Link href="/">
          <Button variant="ghost" className="text-gray-600 hover:text-gray-800">
            <ArrowLeft className="mr-2 h-4 w-4" />
            이전으로
          </Button>
        </Link>
      </div>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-green-700">나눔터 회원가입</CardTitle>
          <CardDescription>
            건설 폐자재 나눔 플랫폼에 가입하여 더 나은 건설 환경을 만들어보세요
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="userType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      회원 유형 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-4">
                        <Button
                          type="button"
                          variant={field.value === "donor" ? "default" : "outline"}
                          onClick={() => field.onChange("donor")}
                          className="h-16 flex flex-col gap-1"
                        >
                          <span className="font-semibold">기부자</span>
                          <span className="text-sm opacity-80">자재 제공</span>
                        </Button>
                        <Button
                          type="button"
                          variant={field.value === "beneficiary" ? "default" : "outline"}
                          onClick={() => field.onChange("beneficiary")}
                          className="h-16 flex flex-col gap-1"
                        >
                          <span className="font-semibold">수혜자</span>
                          <span className="text-sm opacity-80">자재 요청</span>
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      이름 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="홍길동" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      이메일 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input 
                          placeholder="example@email.com" 
                          type="email" 
                          {...field}
                          className={isEmailVerified ? "border-green-500" : ""}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => checkDuplicate("email")}
                          disabled={checkingField === "email"}
                          className="whitespace-nowrap"
                        >
                          {checkingField === "email" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <AlertCircle className="h-4 w-4 mr-1" />
                          )}
                          중복확인
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={sendVerificationCode}
                          disabled={isSendingCode || !field.value}
                          className="whitespace-nowrap"
                        >
                          {isSendingCode ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : isEmailVerified ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Mail className="h-4 w-4" />
                          )}
                          {isEmailVerified ? "인증완료" : "인증"}
                        </Button>
                      </div>
                    </FormControl>
                    {!isEmailVerified && (
                      <div className="flex gap-2 mt-2">
                        <Input
                          placeholder="인증번호를 입력하세요"
                          value={emailVerificationCode}
                          onChange={(e) => setEmailVerificationCode(e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={verifyCode}
                          disabled={isVerifyingCode || !emailVerificationCode}
                          className="whitespace-nowrap"
                        >
                          {isVerifyingCode ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "확인"
                          )}
                        </Button>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="nickname"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      닉네임 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input placeholder="나눔이" {...field} />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => checkDuplicate("nickname")}
                          disabled={checkingField === "nickname"}
                          className="whitespace-nowrap"
                        >
                          {checkingField === "nickname" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <AlertCircle className="h-4 w-4 mr-1" />
                          )}
                          중복확인
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      전화번호 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input placeholder="010-1234-5678" {...field} />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => checkDuplicate("phone")}
                          disabled={checkingField === "phone"}
                          className="whitespace-nowrap"
                        >
                          {checkingField === "phone" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <AlertCircle className="h-4 w-4 mr-1" />
                          )}
                          중복확인
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>주소</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Textarea 
                          placeholder="주소를 입력하거나 현재 위치 버튼을 사용하세요" 
                          className="flex-1"
                          {...field} 
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={getCurrentLocation}
                        disabled={isGettingLocation}
                        title="현재 위치 가져오기"
                      >
                        {isGettingLocation ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <MapPin className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      비밀번호 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="비밀번호를 입력하세요" type="password" {...field} />
                    </FormControl>
                    <p className="text-sm text-gray-600 mt-1">
                      대문자, 소문자, 숫자 포함 8자리 이상
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      비밀번호 확인 <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="비밀번호를 다시 입력하세요" type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full" 
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    회원가입 중...
                  </>
                ) : (
                  "회원가입"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              이미 계정이 있으신가요?{" "}
              <Link href="/login" className="text-green-600 hover:underline">
                로그인
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>


    </div>
  );
}