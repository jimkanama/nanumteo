import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, ArrowLeft, Mail, Check, CheckCircle } from "lucide-react";
import { z } from "zod";

const emailVerificationSchema = z.object({
  email: z.string().email("올바른 이메일 주소를 입력해주세요"),
});

const passwordResetSchema = z.object({
  password: z.string()
    .min(8, "비밀번호는 8자 이상이어야 합니다")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "대문자, 소문자, 숫자를 포함해야 합니다"),
  confirmPassword: z.string().min(8, "비밀번호는 최소 8자 이상이어야 합니다"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "비밀번호가 일치하지 않습니다",
  path: ["confirmPassword"],
});

type EmailVerificationForm = z.infer<typeof emailVerificationSchema>;
type PasswordResetForm = z.infer<typeof passwordResetSchema>;

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"email" | "verify" | "reset" | "success">("email");
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const { toast } = useToast();

  const emailForm = useForm<EmailVerificationForm>({
    resolver: zodResolver(emailVerificationSchema),
    defaultValues: {
      email: "",
    },
  });

  const passwordForm = useForm<PasswordResetForm>({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const sendVerificationCode = async (data: EmailVerificationForm) => {
    setIsSendingCode(true);

    try {
      const response = await apiRequest("POST", "/api/auth/send-reset-code", { email: data.email });
      const result = await response.json();

      setEmail(data.email);
      setStep("verify");

      toast({
        title: "인증번호 발송",
        description: "이메일로 인증번호를 발송했습니다.",
      });

      // 개발용 - 콘솔에 인증번호 표시
      if (result.code) {
        console.log("개발용 인증번호:", result.code);
        toast({
          title: "개발용 인증번호",
          description: `인증번호: ${result.code}`,
        });
      }
    } catch (error: any) {
      toast({
        title: "발송 실패",
        description: error.message || "인증번호 발송에 실패했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsSendingCode(false);
    }
  };

  const verifyCode = async () => {
    if (!verificationCode) {
      toast({
        title: "인증번호 입력 필요",
        description: "인증번호를 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);

    try {
      await apiRequest("POST", "/api/auth/verify-reset-code", { 
        email, 
        code: verificationCode 
      });

      setStep("reset");
      toast({
        title: "인증 완료",
        description: "새로운 비밀번호를 설정해주세요.",
      });
    } catch (error: any) {
      toast({
        title: "인증 실패",
        description: error.message || "인증번호가 올바르지 않습니다.",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const resetPassword = async (data: PasswordResetForm) => {
    setIsResetting(true);

    try {
      await apiRequest("POST", "/api/auth/reset-password", { 
        email,
        code: verificationCode,
        newPassword: data.password 
      });

      setStep("success");
      toast({
        title: "비밀번호 재설정 완료",
        description: "새로운 비밀번호로 로그인해주세요.",
      });
    } catch (error: any) {
      toast({
        title: "재설정 실패",
        description: error.message || "비밀번호 재설정에 실패했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="container max-w-md mx-auto py-8">
      <div className="mb-4">
        <Link href="/login">
          <Button variant="ghost" className="text-gray-600 hover:text-gray-800">
            <ArrowLeft className="mr-2 h-4 w-4" />
            로그인으로 돌아가기
          </Button>
        </Link>
      </div>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-green-700">비밀번호 재설정</CardTitle>
          <CardDescription>
            {step === "email" && "이메일 주소를 입력하세요"}
            {step === "verify" && "인증번호를 확인하세요"}
            {step === "reset" && "새로운 비밀번호를 입력하세요"}
            {step === "success" && "비밀번호가 재설정되었습니다"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "email" && (
            <Form {...emailForm}>
              <form onSubmit={emailForm.handleSubmit(sendVerificationCode)} className="space-y-4">
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>이메일</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="example@email.com" 
                          type="email" 
                          {...field}
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isSendingCode}
                >
                  {isSendingCode ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      인증번호 발송 중...
                    </>
                  ) : (
                    <>
                      <Mail className="mr-2 h-4 w-4" />
                      인증번호 받기
                    </>
                  )}
                </Button>
              </form>
            </Form>
          )}

          {step === "verify" && (
            <div className="space-y-4">
              <div className="text-sm text-gray-600">
                <p className="mb-2">{email}로 인증번호를 발송했습니다.</p>
                <p>이메일을 확인하고 인증번호를 입력해주세요.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">인증번호</label>
                <Input
                  placeholder="6자리 인증번호"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  maxLength={6}
                  data-testid="input-verification-code"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep("email")}
                >
                  이전
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={verifyCode}
                  disabled={isVerifying || !verificationCode}
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      확인 중...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      확인
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {step === "reset" && (
            <Form {...passwordForm}>
              <form onSubmit={passwordForm.handleSubmit(resetPassword)} className="space-y-4">
                <FormField
                  control={passwordForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>새 비밀번호</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="새 비밀번호를 입력하세요" 
                          type="password" 
                          {...field}
                          data-testid="input-new-password"
                        />
                      </FormControl>
                      <p className="text-sm text-gray-600 mt-1">
                        대문자, 소문자, 숫자 포함 8자리 이상
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={passwordForm.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>비밀번호 확인</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="비밀번호를 다시 입력하세요" 
                          type="password" 
                          {...field}
                          data-testid="input-confirm-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isResetting}
                >
                  {isResetting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      재설정 중...
                    </>
                  ) : (
                    "비밀번호 재설정"
                  )}
                </Button>
              </form>
            </Form>
          )}

          {step === "success" && (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-800 mb-2">
                  비밀번호가 재설정되었습니다
                </p>
                <p className="text-sm text-gray-600">
                  새로운 비밀번호로 로그인해주세요
                </p>
              </div>
              <Button 
                className="w-full"
                onClick={() => setLocation("/login")}
              >
                로그인하러 가기
              </Button>
            </div>
          )}

          {step === "email" && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                이메일을 잊으셨나요?{" "}
                <Link href="/find-email" className="text-green-600 hover:underline">
                  이메일 찾기
                </Link>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
