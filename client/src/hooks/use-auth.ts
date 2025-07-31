import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/user/me"],
    retry: false,
  });

  return {
    user,
    isAuthenticated: !!user && !error,
    isLoading,
    error,
  };
}