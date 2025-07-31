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
import { MapPin, Loader2, Mail, Check, ArrowLeft, Eye, EyeOff } from "lucide-react";

export default function Register() {
  const [, setLocation] = useLocation();
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [emailVerificationCode, setEmailVerificationCode] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { toast } = useToast();

  // 비밀번호 유효성 검사 함수
  const validatePassword = (password: string) => {
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasMinLength = password.length >= 8;
    
    return {
      hasLetter,
      hasNumber,
      hasMinLength,
      isValid: hasLetter && hasNumber && hasMinLength
    };
  };

  const passwordValue = form.watch("password") || "";
  const passwordValidation = validatePassword(passwordValue);

  const form = useForm<UserRegistration>({
    resolver: zodResolver(userRegistrationSchema),
    defaultValues: {
      name: "",
      username: "",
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
      toast({
        title: "회원가입 성공",
        description: "회원가입이 완료되었습니다. 로그인해주세요.",
      });
      setLocation("/login");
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
        description: error.message || "인증번호가 올바르지 않습니다.",
        variant: "destructive",
      });
    } finally {
      setIsVerifyingCode(false);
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
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이름</FormLabel>
                    <FormControl>
                      <Input placeholder="홍길동" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사용자명</FormLabel>
                    <FormControl>
                      <Input placeholder="username123" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                    <FormLabel>닉네임</FormLabel>
                    <FormControl>
                      <Input placeholder="나눔이" {...field} />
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
                      <Input placeholder="010-1234-5678" {...field} />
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
                      비밀번호 <span className={passwordValidation.isValid ? "text-green-500" : "text-red-500"}>*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input 
                          placeholder="비밀번호를 입력하세요" 
                          type={showPassword ? "text" : "password"}
                          className="pr-10"
                          {...field} 
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <div className="text-sm mt-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={passwordValidation.hasMinLength ? "text-green-500" : "text-red-500"}>
                          {passwordValidation.hasMinLength ? "✓" : "✗"}
                        </span>
                        <span className={passwordValidation.hasMinLength ? "text-green-600" : "text-gray-600"}>
                          8자리 이상
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={passwordValidation.hasLetter ? "text-green-500" : "text-red-500"}>
                          {passwordValidation.hasLetter ? "✓" : "✗"}
                        </span>
                        <span className={passwordValidation.hasLetter ? "text-green-600" : "text-gray-600"}>
                          영문 포함
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={passwordValidation.hasNumber ? "text-green-500" : "text-red-500"}>
                          {passwordValidation.hasNumber ? "✓" : "✗"}
                        </span>
                        <span className={passwordValidation.hasNumber ? "text-green-600" : "text-gray-600"}>
                          숫자 포함
                        </span>
                      </div>
                    </div>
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
                      <div className="relative">
                        <Input 
                          placeholder="비밀번호를 다시 입력하세요" 
                          type={showConfirmPassword ? "text" : "password"}
                          className="pr-10"
                          {...field} 
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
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