"use client";

import { useAuth } from "./AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { LogOut, User, GraduationCap, MessageCircle, Home, Users, Calendar, ClipboardList } from "lucide-react";
import BackButton from "./BackButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";

export default function NavHeader({
  showBackButton = true,
  title = "",
  showBranding = false,
  variant = "default", // "default" or "compact"
  unreadCount = 0
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const getInitials = (name) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map(word => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (path) => {
    if (path === "/student" && pathname?.startsWith("/student")) return true;
    if (path === "/tutor" && pathname?.startsWith("/tutor")) return true;
    return pathname === path;
  };

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Left Section - Branding and Navigation */}
        <div className="flex items-center space-x-6">

          {showBranding && (
            <Link href="/" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
              <GraduationCap className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">TutorLink</h1>
                {variant === "default" && (
                  <p className="text-sm text-gray-600 hidden sm:block">
                    Connect with tutors and accelerate your learning
                  </p>
                )}
              </div>
            </Link>
          )}

          {/* Navigation Links - Only show when user is authenticated */}
          {user && (
            <nav className="hidden md:flex items-center space-x-4">
              <Link
                href={user.role === "student" ? "/student" : "/tutor"}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive(user.role === "student" ? "/student" : "/tutor")
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/messenger"
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors relative ${
                  isActive("/messenger")
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>Messenger</span>
                {unreadCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-red-500 text-white text-xs px-1.5 py-0.5 min-w-[18px] h-[18px] flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </Link>

              <Link
                href="/calendar"
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive("/calendar")
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Calendar</span>
              </Link>

              <Link
                href="/assignments"
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive("/assignments")
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Assignments</span>
              </Link>
            </nav>
          )}

          {title && !showBranding && (
            <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
          )}
        </div>

        {/* Right Section - User Info and Actions */}
        <div className="flex items-center space-x-4">
          {user && (
            <>

              {/* User Avatar */}
              <div className="flex items-center space-x-3">
                <Avatar className="size-8">
                  <AvatarImage src={user.photoURL} alt={user.name || "User"} />
                  <AvatarFallback className="bg-blue-500 text-white text-sm">
                    {getInitials(user.name || user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">
                    {user.name || "User"}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {user.role || "Student"}
                  </p>
                </div>
              </div>

              {/* Logout Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-500 hover:text-gray-700"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline ml-2">Logout</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation - Show on small screens */}
      {user && (
        <div className="md:hidden mt-3 pt-3 border-t border-gray-200">
          <nav className="flex items-center justify-center space-x-4">
            <Link
              href={user.role === "student" ? "/student" : "/tutor"}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive(user.role === "student" ? "/student" : "/tutor")
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            <Link
              href="/messenger"
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive("/messenger")
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>Messenger</span>
            </Link>

            <Link
              href="/calendar"
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive("/calendar")
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Calendar</span>
            </Link>

            <Link
              href="/assignments"
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive("/assignments")
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>Assignments</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}