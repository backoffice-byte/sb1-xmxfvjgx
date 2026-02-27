import React, { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  GraduationCap,
  UserCog,
  Puzzle,
  Calendar,
  ClipboardCheck,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Moon,
  Sun,
  Sparkles,
  FileText,
  FolderOpen,
  TrendingUp,
  AlertTriangle,
  Bot,
  Upload,
  History,
  ShieldAlert,
  BarChart3,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { usePermissions } from '../hooks/usePermissions';
import { AIAssistant } from './AIAssistant';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openDropdowns, setOpenDropdowns] = useState<Set<string>>(new Set());
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { allowedModules, getModulesByCategory, loading: permissionsLoading } = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const toggleDropdown = (moduleKey: string) => {
    setOpenDropdowns(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleKey)) {
        newSet.delete(moduleKey);
      } else {
        newSet.add(moduleKey);
      }
      return newSet;
    });
  };

  const iconMap: Record<string, any> = {
    LayoutDashboard,
    Users,
    TrendingUp,
    MessageSquare,
    GraduationCap,
    UserCog,
    Puzzle,
    ClipboardCheck,
    FileText,
    FolderOpen,
    Calendar,
    Bell,
    Settings,
    AlertTriangle,
    Bot,
    Upload,
    History,
    ShieldAlert,
    BarChart3,
    CheckCircle,
    Target: TrendingUp
  };

  const navigationSections = [
    {
      title: 'NAVEGAÇÃO',
      items: getModulesByCategory('navegacao').map(module => ({
        name: module.module_name,
        href: module.module_path,
        icon: iconMap[module.module_icon] || LayoutDashboard,
        moduleKey: module.module_key,
        children: module.children
      }))
    },
    {
      title: 'SISTEMA',
      items: getModulesByCategory('sistema').map(module => ({
        name: module.module_name,
        href: module.module_path,
        icon: iconMap[module.module_icon] || Settings,
        moduleKey: module.module_key,
        children: module.children
      }))
    }
  ].filter(section => section.items.length > 0);

  const filteredSections = navigationSections;

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      consultor: 'Consultor',
      avaliador: 'Avaliador',
      supervisor: 'Supervisor',
      administrador: 'Administrador',
      qualidade: 'Qualidade',
    };
    return labels[role] || role;
  };

  if (permissionsLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${
        theme === 'dark' ? 'bg-gray-950' : 'bg-gray-50'
      }`}>
        <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
          theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
        }`}></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark' ? 'bg-gray-950' : 'bg-gray-50'
    }`}>
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          theme === 'dark'
            ? 'bg-gray-900 border-r border-cyan-500/20'
            : 'bg-white border-r border-gray-200'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className={`flex items-center justify-between h-16 px-6 ${
            theme === 'dark'
              ? 'border-b border-cyan-500/20'
              : 'border-b border-gray-200'
          }`}>
            <div className="flex items-center gap-2">
              <Sparkles className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h1 className={`text-xl font-bold ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent'
                  : 'text-blue-600'
              }`}>Gestão HAG</h1>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className={`lg:hidden transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-cyan-400' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 px-4 py-6 overflow-y-auto">
            {filteredSections.map((section, sectionIndex) => (
              <div key={section.title} className={sectionIndex > 0 ? 'mt-6' : ''}>
                <h3 className={`px-4 mb-2 text-xs font-semibold uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                }`}>
                  {section.title}
                </h3>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = location.pathname === item.href;
                    const hasChildren = item.children && item.children.length > 0;
                    const isDropdownOpen = openDropdowns.has(item.moduleKey);

                    if (hasChildren) {
                      return (
                        <div key={item.name}>
                          <button
                            onClick={() => toggleDropdown(item.moduleKey)}
                            className={`flex items-center justify-between w-full gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                              theme === 'dark'
                                ? 'text-gray-300 hover:bg-gray-800 hover:text-cyan-400'
                                : 'text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <item.icon className="w-5 h-5" />
                              {item.name}
                            </div>
                            <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {isDropdownOpen && (
                            <div className="ml-4 mt-1 space-y-1">
                              {item.children?.map((child) => {
                                const childIcon = iconMap[child.module_icon] || LayoutDashboard;
                                const isChildActive = location.pathname === child.module_path;
                                return (
                                  <Link
                                    key={child.module_name}
                                    to={child.module_path}
                                    className={`flex items-center gap-3 px-4 py-2 text-sm rounded-lg transition-all ${
                                      isChildActive
                                        ? theme === 'dark'
                                          ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30'
                                          : 'bg-blue-50 text-blue-700'
                                        : theme === 'dark'
                                        ? 'text-gray-400 hover:bg-gray-800 hover:text-cyan-400'
                                        : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                  >
                                    {React.createElement(childIcon, { className: 'w-4 h-4' })}
                                    {child.module_name}
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                          isActive
                            ? theme === 'dark'
                              ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30'
                              : 'bg-blue-50 text-blue-700'
                            : theme === 'dark'
                            ? 'text-gray-300 hover:bg-gray-800 hover:text-cyan-400'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <item.icon className="w-5 h-5" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className={`p-4 ${
            theme === 'dark' ? 'border-t border-cyan-500/20' : 'border-t border-gray-200'
          }`}>
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className={`flex items-center justify-between w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'text-gray-300 hover:bg-gray-800'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${
                    theme === 'dark'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                      : 'bg-blue-600'
                  }`}>
                    {profile?.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="font-medium">{profile?.full_name}</p>
                    <p className={`text-xs ${
                      theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                    }`}>{profile && getRoleLabel(profile.role)}</p>
                  </div>
                </div>
                <ChevronDown className="w-4 h-4" />
              </button>

              {profileMenuOpen && (
                <div className={`absolute bottom-full left-0 right-0 mb-2 rounded-lg shadow-lg overflow-hidden ${
                  theme === 'dark'
                    ? 'bg-gray-800 border border-cyan-500/20'
                    : 'bg-white border border-gray-200'
                }`}>
                  <button
                    onClick={handleSignOut}
                    className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium transition-colors ${
                      theme === 'dark'
                        ? 'text-red-400 hover:bg-gray-700'
                        : 'text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                    Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={`transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : ''}`}>
        <header className={`sticky top-0 z-40 h-16 flex items-center px-6 backdrop-blur-sm ${
          theme === 'dark'
            ? 'bg-gray-900/90 border-b border-cyan-500/20'
            : 'bg-white/90 border-b border-gray-200'
        }`}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`mr-4 transition-colors ${
              theme === 'dark' ? 'text-gray-400 hover:text-cyan-400' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex-1">
            <h2 className={`text-lg font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {navigationSections
                .flatMap(section => section.items)
                .find((item) => item.href === location.pathname)?.name || 'Painel'}
            </h2>
          </div>

          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg transition-all ${
              theme === 'dark'
                ? 'bg-gray-800 text-cyan-400 hover:bg-gray-700'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </header>

        <main className="p-6">{children}</main>
      </div>

      <AIAssistant />
    </div>
  );
}
