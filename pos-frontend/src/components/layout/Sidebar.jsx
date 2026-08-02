import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowDownCircle,
  Coffee,
  CreditCard,
  Folder,
  Grid,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  MessageSquareHeart,
  Package,
  ShoppingCart,
  Sliders,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore.js';
import { MENU_CONFIG } from '../../routes/menuConfig.js';

const MENU_ICONS = {
  ArrowDownCircle,
  Coffee,
  CreditCard,
  Folder,
  Grid,
  LayoutDashboard,
  ListTodo,
  MessageSquareHeart,
  Package,
  ShoppingCart,
  Sliders,
  Ticket,
  Users,
  Wallet,
};

function DynamicIcon({ name, className }) {
  const IconComponent = MENU_ICONS[name] ?? HelpCircle;
  return <IconComponent className={className} />;
}

export default function Sidebar() {
  const user = useAuthStore((state) => state.user);

  // Determine menu config based on role (default to STAFF if multiple/undefined)
  const isAdmin = user?.roles?.includes('ADMIN');
  const menuItems = isAdmin ? MENU_CONFIG.ADMIN : MENU_CONFIG.STAFF;

  return (
    <aside className="w-64 bg-cream-card border-r border-cream-border flex flex-col h-full">
      {/* Brand logo/name */}
      <div className="p-6 border-b border-cream-border flex items-center gap-3">
        <Coffee className="h-8 w-8 text-coffee" />
        <div>
          <h1 className="text-xl font-bold text-coffee font-sans leading-none">Coffee POS</h1>
          <span className="text-xs text-coffee-light font-sans font-medium">Hệ thống quản lý</span>
        </div>
      </div>

      {/* Navigation menu list */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item, idx) => {
          return (
            <NavLink
              key={idx}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans font-medium text-sm transition-colors ${
                  isActive
                    ? 'bg-coffee text-cream shadow-sm'
                    : 'text-coffee hover:bg-cream/50 hover:text-coffee'
                }`
              }
            >
              <DynamicIcon name={item.icon} className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Role Label */}
      <div className="p-4 border-t border-cream-border text-center">
        <span className="text-xs text-coffee-light font-sans font-semibold uppercase tracking-wider">
          Vai trò: {isAdmin ? 'Quản trị viên' : 'Nhân viên'}
        </span>
      </div>
    </aside>
  );
}
