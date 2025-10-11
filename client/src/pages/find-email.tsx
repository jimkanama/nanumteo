import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, ArrowLeft, Mail, CheckCircle } from "lucide-react";
import { z } from "zod";

const findEmailSchema = z.object({
  nickname: z.string().min(1, "닉네임을 입력해주세요"),
  phone: z.string().min(1, "전화번호를 입력해주세요"),
});

type FindEmailForm = z.infer<typeof findEmailSchema>;

export default function FindEmail() {
  const [foundEmail, setFoundEmail] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const form = useForm<FindEmailForm>({
    resolver: zodResolver(findEmailSchema),
    defaultValues: {
      nickname: "",
      phone: "",
    },
  });

  const onSubmit = async (data: FindEmailForm) => {
    setIsSearching(true);
    setFoundEmail(null);

    try {
      const response = await apiRequest("POST", "/api/auth/find-email", data);
      const result = await response.json();

      if (result.email) {
        setFoundEmail(result.email);
        toast({
          title: "이메일을 찾았습니다",
          description: "등록된 이메일 주소를 확인하세요.",
        });
      } else {
        toast({
          title: "이메일을 찾을 수 없습니다",
          description: "입력하신 정보와 일치하는 계정이 없습니다.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "조회 실패",
        description: error.message || "이메일 조회 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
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
          <CardTitle className="text-2xl font-bold text-green-700">이메일 찾기</CardTitle>
          <CardDescription>
            가입 시 등록한 닉네임과 전화번호를 입력하세요
          </CardDescription>
        </CardHeader>
        <CardContent>
          {foundEmail ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">회원님의 이메일은</p>
                <div className="flex items-center justify-center gap-2 p-4 bg-gray-50 rounded-lg">
                  <Mail className="w-5 h-5 text-green-600" />
                  <p className="text-lg font-semibold text-gray-800">{foundEmail}</p>
                </div>
              </div>
              <div className="pt-4">
                <Link href="/login">
                  <Button className="w-full">
                    로그인하러 가기
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="nickname"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>닉네임</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="가입 시 사용한 닉네임" 
                          {...field}
                          data-testid="input-nickname"
                        />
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
                      <FormLabel>전화번호</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="010-1234-5678" 
                          {...field}
                          data-testid="input-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isSearching}
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      조회 중...
                    </>
                  ) : (
                    "이메일 찾기"
                  )}
                </Button>
              </form>
            </Form>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              비밀번호를 잊으셨나요?{" "}
              <Link href="/reset-password" className="text-green-600 hover:underline">
                비밀번호 재설정
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
