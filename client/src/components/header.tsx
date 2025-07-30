import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { 
  Home, 
  Upload, 
  ShoppingBag, 
  BarChart3, 
  Recycle,
  Menu,
  X,
  Search,
  User,
  LogOut,
  Settings
} from "lucide-react";
import { useState } from "react";
import { queryClient } from "@/lib/queryClient";

export default function Header() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Get current user data
  const { data: user } = useQuery<{
    id: string;
    name: string;
    email: string;
    nickname: string;
    userType: "donor" | "beneficiary" | "admin";
    carbonPoints: number;
    totalCarbonSaved: number;
    level: string;
  }>({
    queryKey: ["/api/user/me"],
  });

  // Role-based navigation
  const getNavigation = () => {
    const baseNavigation = [
      { name: "홈", href: "/", icon: Home },
      { name: "AI 재활용 가이드", href: "/recycling-guide", icon: Recycle },
      { name: "포인트샵", href: "/shop", icon: ShoppingBag },
      { name: "대시보드", href: "/dashboard", icon: BarChart3 },
    ];

    if (!user) return baseNavigation;

    // Add role-specific navigation
    if (user.userType === "donor") {
      return [
        ...baseNavigation.slice(0, 1), // Keep 홈
        { name: "자재 등록", href: "/upload", icon: Upload },
        ...baseNavigation.slice(1), // Rest of navigation
      ];
    } else if (user.userType === "beneficiary") {
      return [
        ...baseNavigation.slice(0, 1), // Keep 홈
        { name: "폐자재 찾기", href: "/search", icon: Search },
        ...baseNavigation.slice(1), // Rest of navigation
      ];
    } else if (user.userType === "admin") {
      return [
        ...baseNavigation.slice(0, 1), // Keep 홈
        { name: "관리자 대시보드", href: "/admin", icon: Settings },
        ...baseNavigation.slice(1), // Rest of navigation
      ];
    }

    return baseNavigation;
  };

  const navigation = getNavigation();

  const isActive = (href: string) => {
    return location === href;
  };

  const handleLogout = async () => {
    try {
      // Clear user data from cache
      queryClient.setQueryData(["/api/user/me"], null);
      queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      
      // In a real app, you would call a logout API
      // await apiRequest("POST", "/api/logout");
      
      // Redirect to home page
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      // Force redirect even if logout API fails
      window.location.href = "/";
    }
  };

  return (
    <header className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                <Recycle className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-800">나눔터</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            <nav className="flex space-x-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant={isActive(item.href) ? "default" : "ghost"}
                      className="flex items-center space-x-2"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Button>
                  </Link>
                );
              })}
            </nav>

            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2 hover:bg-slate-100">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback>{user.name?.charAt(0) || user.nickname?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <div className="text-sm font-medium">{user.nickname || user.name}</div>
                      <div className="text-xs text-slate-500 capitalize">
                        {user.userType === "donor" ? "기부자" : user.userType === "beneficiary" ? "수혜자" : "관리자"}
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link href="/my-page" className="flex items-center space-x-2 w-full">
                      <User className="w-4 h-4" />
                      <span>마이페이지</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="flex items-center space-x-2 w-full">
                      <Settings className="w-4 h-4" />
                      <span>설정</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleLogout}
                    className="flex items-center space-x-2 w-full text-red-600 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>로그아웃</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-2">
                <Link href="/login">
                  <Button variant="ghost">로그인</Button>
                </Link>
                <Link href="/register">
                  <Button>회원가입</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant={isActive(item.href) ? "default" : "ghost"}
                      className="w-full justify-start flex items-center space-x-2"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Button>
                  </Link>
                );
              })}
              
              {user ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-red-600 mt-4"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleLogout();
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  로그아웃
                </Button>
              ) : (
                <div className="flex flex-col gap-2 mt-4">
                  <Link href="/login">
                    <Button variant="ghost" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                      로그인
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                      회원가입
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}