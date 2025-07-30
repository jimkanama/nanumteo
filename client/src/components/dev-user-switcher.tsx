import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Crown, ShieldCheck, UserIcon } from "lucide-react";

interface TestUser {
  id: string;
  name: string;
  nickname: string;
  userType: "admin" | "donor" | "beneficiary";
  level: string;
  carbonPoints: number;
}

export default function DevUserSwitcher() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const queryClient = useQueryClient();

  // Fetch available test users
  const { data: users, isLoading } = useQuery<TestUser[]>({
    queryKey: ["/api/dev/users"],
  });

  // Get current user
  const { data: currentUser } = useQuery({
    queryKey: ["/api/user/me"],
  });

  // Switch user mutation
  const switchUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest("POST", "/api/dev/switch-user", { userId });
      return response;
    },
    onSuccess: () => {
      // Invalidate all user-related queries
      queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/materials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/transports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/materials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });

  const handleUserSwitch = () => {
    if (selectedUserId) {
      switchUserMutation.mutate(selectedUserId);
    }
  };

  const getUserIcon = (userType: string) => {
    switch (userType) {
      case "admin":
        return <Crown className="w-4 h-4 text-yellow-600" />;
      case "donor":
        return <ShieldCheck className="w-4 h-4 text-blue-600" />;
      case "beneficiary":
        return <UserIcon className="w-4 h-4 text-green-600" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getUserTypeLabel = (userType: string) => {
    switch (userType) {
      case "admin":
        return "관리자";
      case "donor":
        return "기부자";
      case "beneficiary":
        return "수혜자";
      default:
        return userType;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case "platinum":
        return "bg-slate-100 text-slate-800";
      case "gold":
        return "bg-yellow-100 text-yellow-800";
      case "silver":
        return "bg-gray-100 text-gray-800";
      case "bronze":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <Card className="fixed top-4 right-4 w-80 z-50 bg-white/95 backdrop-blur-sm border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">테스트 사용자 전환</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-gray-500">사용자 목록을 불러오는 중...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="fixed top-4 right-4 w-80 z-50 bg-white/95 backdrop-blur-sm border shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <User className="w-4 h-4" />
          테스트 사용자 전환
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {currentUser && (
          <div className="p-2 bg-blue-50 rounded-lg">
            <div className="text-xs text-gray-600">현재 사용자</div>
            <div className="flex items-center gap-2 mt-1">
              {getUserIcon(currentUser.userType)}
              <span className="font-medium">{currentUser.nickname}</span>
              <Badge variant="outline" className={getLevelColor(currentUser.level)}>
                {currentUser.level}
              </Badge>
            </div>
            <div className="text-xs text-gray-600 mt-1">
              {getUserTypeLabel(currentUser.userType)} • {currentUser.carbonPoints}P
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger>
              <SelectValue placeholder="사용자 선택" />
            </SelectTrigger>
            <SelectContent>
              {users?.map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  <div className="flex items-center gap-2">
                    {getUserIcon(user.userType)}
                    <span>{user.nickname}</span>
                    <Badge variant="outline" className={getLevelColor(user.level)}>
                      {user.level}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={handleUserSwitch}
            disabled={!selectedUserId || switchUserMutation.isPending}
            className="w-full"
            size="sm"
          >
            {switchUserMutation.isPending ? "전환 중..." : "사용자 전환"}
          </Button>
        </div>

        <div className="text-xs text-gray-500 border-t pt-2">
          개발 전용 기능입니다. 모든 역할의 기능을 테스트할 수 있습니다.
        </div>
      </CardContent>
    </Card>
  );
}