import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/user/me"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Check if error is 401 (not authenticated)
  const isNotAuthenticated = error && (error as any).message?.includes('401');

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !isNotAuthenticated,
    isGuest: !user && !isLoading && isNotAuthenticated, // User is in guest mode
    error,
  };
}