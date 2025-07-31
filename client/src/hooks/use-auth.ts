import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/user/me"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5분간 캐시 유지
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    error
  };
}