import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { userLoginSchema, type UserLogin } from "@shared/schema";
import { Loader2, ArrowLeft } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<UserLogin>({
    resolver: zodResolver(userLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: UserLogin) => {
      return await apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: () => {
      toast({
        title: "로그인 성공",
        description: "나눔터에 오신 것을 환영합니다!",
      });
      setLocation("/");
      window.location.reload(); // Refresh to update auth state
    },
    onError: (error: any) => {
      toast({
        title: "로그인 실패",
        description: error.message || "이메일 또는 비밀번호가 올바르지 않습니다.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: UserLogin) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-gradient-to-b from-slate-50 to-white">
      <div className="mb-6 w-full max-w-md">
        <Link href="/">
          <Button variant="ghost" className="text-slate-500 hover:text-slate-700">
            <ArrowLeft className="mr-2 h-4 w-4" />
            이전으로
          </Button>
        </Link>
      </div>
      <Card className="w-full max-w-md rounded-2xl premium-shadow-lg border-0">
        <CardHeader className="text-center pb-2 pt-8">
          <CardTitle className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-emerald-700 to-teal-600">나눔터 로그인</CardTitle>
          <CardDescription className="text-slate-500 mt-2">
            건설 폐자재 나눔 플랫폼에 로그인하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일</FormLabel>
                    <FormControl>
                      <Input placeholder="example@email.com" type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호</FormLabel>
                    <FormControl>
                      <Input placeholder="비밀번호를 입력하세요" type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl h-11 font-semibold shadow-sm" 
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    로그인 중...
                  </>
                ) : (
                  "로그인"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-4 flex justify-center gap-4 text-sm">
            <Link href="/find-email" className="text-slate-500 hover:text-emerald-600 transition-colors hover:underline">
              이메일 찾기
            </Link>
            <span className="text-slate-300">|</span>
            <Link href="/reset-password" className="text-slate-500 hover:text-emerald-600 transition-colors hover:underline">
              비밀번호 재설정
            </Link>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              계정이 없으신가요?{" "}
              <Link href="/register" className="text-emerald-600 font-semibold hover:underline">
                회원가입
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}