import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

interface DuplicateCheckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field: "email" | "nickname" | "phone";
  currentValue: string;
  onValueChange: (value: string) => void;
}

const fieldLabels = {
  email: "이메일",
  nickname: "닉네임", 
  phone: "전화번호"
};

const fieldPlaceholders = {
  email: "example@email.com",
  nickname: "새로운닉네임",
  phone: "010-1234-5678"
};

export function DuplicateCheckDialog({
  open,
  onOpenChange,
  field,
  currentValue,
  onValueChange,
}: DuplicateCheckDialogProps) {
  const [newValue, setNewValue] = useState(currentValue);
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{ isAvailable: boolean; checked: boolean }>({
    isAvailable: false,
    checked: false,
  });
  const { toast } = useToast();

  const checkDuplicate = async () => {
    if (!newValue.trim()) {
      toast({
        title: "입력 오류",
        description: `${fieldLabels[field]}을(를) 입력해주세요.`,
        variant: "destructive",
      });
      return;
    }

    setIsChecking(true);
    try {
      const response = await apiRequest("POST", `/api/auth/check-${field}`, { 
        [field]: newValue 
      });
      const data = await response.json();
      
      setCheckResult({
        isAvailable: data.isAvailable,
        checked: true,
      });

      if (data.isAvailable) {
        toast({
          title: "사용 가능",
          description: `사용 가능한 ${fieldLabels[field]}입니다.`,
        });
      } else {
        toast({
          title: "중복됨",
          description: `이미 사용 중인 ${fieldLabels[field]}입니다.`,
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
      setIsChecking(false);
    }
  };

  const handleSave = () => {
    if (!checkResult.checked) {
      toast({
        title: "중복 확인 필요",
        description: "먼저 중복 확인을 해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (!checkResult.isAvailable) {
      toast({
        title: "사용 불가",
        description: "사용 가능한 값으로 변경해주세요.",
        variant: "destructive",
      });
      return;
    }

    onValueChange(newValue);
    onOpenChange(false);
    toast({
      title: "변경 완료",
      description: `${fieldLabels[field]}이(가) 변경되었습니다.`,
    });
  };

  const handleValueChange = (value: string) => {
    setNewValue(value);
    setCheckResult({ isAvailable: false, checked: false });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{fieldLabels[field]} 변경</DialogTitle>
          <DialogDescription>
            새로운 {fieldLabels[field]}을(를) 입력하고 중복 확인을 해주세요.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor={field} className="text-right">
              {fieldLabels[field]}
            </Label>
            <div className="col-span-3 flex gap-2">
              <Input
                id={field}
                value={newValue}
                onChange={(e) => handleValueChange(e.target.value)}
                placeholder={fieldPlaceholders[field]}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={checkDuplicate}
                disabled={isChecking}
              >
                {isChecking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "중복확인"
                )}
              </Button>
            </div>
          </div>
          
          {checkResult.checked && (
            <div className="flex items-center gap-2 text-sm">
              {checkResult.isAvailable ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-green-600">사용 가능한 {fieldLabels[field]}입니다.</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span className="text-red-600">이미 사용 중인 {fieldLabels[field]}입니다.</span>
                </>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!checkResult.checked || !checkResult.isAvailable}
          >
            변경
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}