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
  Settings,
  Download
} from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";

export default function Header() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Get current user data
  const { data: user } = useQuery<{
    id: string;
    name: string;
    email: string;
    nickname: string;
    userType: "user" | "admin";
    accountType: "individual" | "business";
    carbonPoints: number;
    totalCarbonSaved: number;
    level: string;
  }>({
    queryKey: ["/api/user/me"],
  });

  // Navigation configuration
  const getNavigation = () => {
    // Navigation items with authentication requirements
    const allNavigation = [
      { name: "홈", href: "/", icon: Home, requiresAuth: false },
      { name: "자재 등록", href: "/upload", icon: Upload, requiresAuth: true },
      { name: "자재 찾기", href: "/search", icon: Search, requiresAuth: true },
      { name: "포인트샵", href: "/shop", icon: ShoppingBag, requiresAuth: true },
    ];

    // Add admin dashboard for admin users
    if (user?.userType === "admin") {
      allNavigation.push({ name: "관리자 대시보드", href: "/admin", icon: Settings, requiresAuth: true });
    }

    return allNavigation;
  };

  const navigation = getNavigation();

  const isActive = (href: string) => {
    return location === href;
  };

  const handleNavigation = (item: { name: string; href: string; requiresAuth: boolean }) => {
    // If item requires authentication and user is not logged in, redirect to login
    if (item.requiresAuth && !user) {
      window.location.href = "/login";
      return false;
    }
    return true;
  };

  const handleLogout = async () => {
    try {
      console.log("Starting logout process...");
      
      // Clear all queries from cache first
      queryClient.clear();
      
      // Call logout API
      await apiRequest("POST", "/api/auth/logout");
      
      console.log("Logout API successful");
      
      // Clear user data from cache
      queryClient.setQueryData(["/api/user/me"], null);
      queryClient.removeQueries({ queryKey: ["/api/user/me"] });
      
      // Redirect to home page
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      // Force clear cache and redirect to home even if API fails
      queryClient.clear();
      window.location.href = "/";
    }
  };

  const handleDownloadSource = async () => {
    try {
      console.log("Starting source code download...");
      
      // Create a temporary link element and trigger download
      const response = await fetch("/api/download/source", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Include session cookies
      });
      
      if (!response.ok) {
        throw new Error("다운로드에 실패했습니다.");
      }
      
      // Get the filename from response headers
      const contentDisposition = response.headers.get("content-disposition");
      let filename = "nanumteo-source.zip";
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);  
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      // Convert response to blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log("Source code download completed successfully");
    } catch (error) {
      console.error("Download error:", error);
      alert("소스코드 다운로드 중 오류가 발생했습니다.");
    }
  };

  return (
    <header className="glass border-b border-white/20 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-sm">
                <Recycle className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-emerald-700 to-teal-600">나눔터</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            <nav className="flex space-x-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.name}>
                    {item.requiresAuth && !user ? (
                      <Button
                        variant={isActive(item.href) ? "default" : "ghost"}
                        className={isActive(item.href) ? "flex items-center space-x-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "flex items-center space-x-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/50"}
                        onClick={() => handleNavigation(item)}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.name}</span>
                      </Button>
                    ) : (
                      <Link href={item.href}>
                        <Button
                          variant={isActive(item.href) ? "default" : "ghost"}
                          className={isActive(item.href) ? "flex items-center space-x-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "flex items-center space-x-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/50"}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.name}</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2 hover:bg-slate-50 rounded-xl px-3 py-2 transition-colors">
                    <Avatar className="w-8 h-8 ring-2 ring-emerald-100">
                      <AvatarFallback>{user.name?.charAt(0) || user.nickname?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <div className="text-sm font-medium">{user.nickname || user.name}</div>
                      <div className="text-xs text-slate-500">
                        {user.accountType === "business" ? "사업자" : "개인"}
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-lg border border-slate-100">
                  <DropdownMenuItem asChild>
                    <Link href="/my-page" className="flex items-center space-x-2 w-full">
                      <User className="w-4 h-4" />
                      <span>마이페이지</span>
                    </Link>
                  </DropdownMenuItem>
                  {user?.userType === "admin" && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/settings" className="flex items-center space-x-2 w-full">
                          <Settings className="w-4 h-4" />
                          <span>설정</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={handleDownloadSource}
                        className="flex items-center space-x-2 w-full cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>소스코드 다운로드</span>
                      </DropdownMenuItem>
                    </>
                  )}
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
                  <Button className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl">회원가입</Button>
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
          <div className="md:hidden border-t glass">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.name}>
                    {item.requiresAuth && !user ? (
                      <Button
                        variant={isActive(item.href) ? "default" : "ghost"}
                        className="w-full justify-start flex items-center space-x-2"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleNavigation(item);
                        }}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.name}</span>
                      </Button>
                    ) : (
                      <Link href={item.href}>
                        <Button
                          variant={isActive(item.href) ? "default" : "ghost"}
                          className="w-full justify-start flex items-center space-x-2"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.name}</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                );
              })}
              
              {user ? (
                <div className="mt-4 pt-4 border-t border-slate-100/80">
                  {/* User Info */}
                  <div className="flex items-center space-x-3 px-3 py-2 mb-2">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback>{user.name?.charAt(0) || user.nickname?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <div className="text-sm font-medium">{user.nickname || user.name}</div>
                      <div className="text-xs text-slate-500">
                        {user.accountType === "business" ? "사업자" : "개인"} • {user.carbonPoints}P
                      </div>
                    </div>
                  </div>
                  
                  {/* My Page Link */}
                  <Link href="/my-page">
                    <Button
                      variant={isActive("/my-page") ? "default" : "ghost"}
                      className="w-full justify-start flex items-center space-x-2 mb-2"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <User className="w-4 h-4" />
                      <span>마이페이지</span>
                    </Button>
                  </Link>
                  
                  {/* Settings Link (Admin only) */}
                  {user?.userType === "admin" && (
                    <>
                      <Link href="/settings">
                        <Button
                          variant={isActive("/settings") ? "default" : "ghost"}
                          className="w-full justify-start flex items-center space-x-2 mb-2"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          <Settings className="w-4 h-4" />
                          <span>설정</span>
                        </Button>
                      </Link>
                      
                      {/* Download Source Code Button */}
                      <Button
                        variant="ghost"
                        className="w-full justify-start flex items-center space-x-2 mb-2"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleDownloadSource();
                        }}
                      >
                        <Download className="w-4 h-4" />
                        <span>소스코드 다운로드</span>
                      </Button>
                    </>
                  )}
                  
                  {/* Logout Button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-red-600"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    로그아웃
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-4">
                  <Link href="/login">
                    <Button variant="ghost" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                      로그인
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl" onClick={() => setIsMobileMenuOpen(false)}>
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