import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Upload from "@/pages/upload";
import Shop from "@/pages/shop";
import Dashboard from "@/pages/dashboard";
import Checkout from "@/pages/checkout";
import Login from "@/pages/login";
import Register from "@/pages/register";
import RegisterSuccess from "@/pages/register-success";
import RecyclingGuide from "@/pages/recycling-guide";
import Search from "@/pages/search";
import MyPage from "@/pages/my-page";
import AdminDashboard from "@/pages/admin-dashboard";


function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/upload" component={Upload} />
      <Route path="/shop" component={Shop} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/checkout/:transportId" component={Checkout} />
      <Route path="/recycling-guide" component={RecyclingGuide} />
      <Route path="/search" component={Search} />
      <Route path="/my-page" component={MyPage} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/register-success" component={RegisterSuccess} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />

        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
