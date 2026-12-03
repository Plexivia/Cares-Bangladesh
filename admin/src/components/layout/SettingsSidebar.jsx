import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  GalleryHorizontal,
  Image as ImageIcon,
  LogOut,
  Menu,
  Receipt,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/useAuthStore';
import logoImg from '@/assets/logo.png';

const SETTINGS_GROUPS = [
  {
    id: 'cms',
    icon: ImageIcon,
    label: 'CMS Content',
    matchPath: '/admin/settings/cms-content',
    subs: [
      { key: 'brand-assets', label: 'Brand & Banners', to: '/admin/settings/cms-content' },
      { key: 'media-library', label: 'Media Library', to: '/admin/settings/cms-content?tab=library' },
    ],
  },
  {
    id: 'slider',
    icon: GalleryHorizontal,
    label: 'Hero Slider',
    matchPath: '/admin/settings/hero-slider',
    subs: [
      { key: 'slides', label: 'Home Slides', to: '/admin/settings/hero-slider' },
      { key: 'add-slide', label: 'Add New Slide', to: '/admin/settings/hero-slider?new=1' },
    ],
  },
  {
    id: 'seo',
    icon: Search,
    label: 'General & SEO',
    matchPath: '/admin/settings/seo',
    subs: [
      { key: 'metadata', label: 'Metadata & Preview', to: '/admin/settings/seo' },
      { key: 'social', label: 'Social & Indexing', to: '/admin/settings/seo?section=social' },
    ],
  },
  {
    id: 'meta-pixel',
    icon: Share2,
    label: 'Meta Pixel',
    matchPath: '/admin/settings/meta-pixel',
    subs: [
      { key: 'pixel-config', label: 'Pixel & CAPI', to: '/admin/settings/meta-pixel' },
      { key: 'pixel-test', label: 'Test Connection', to: '/admin/settings/meta-pixel?section=test' },
    ],
  },
];

// Renders a muted uppercase section header inside the settings sidebar
const NavLabel = ({ children }) => (
  <li className="px-3 pt-4 pb-1.5 text-[11px] font-bold tracking-widest text-sky-400/90 uppercase group-data-[collapsible=icon]:hidden">
    {children}
  </li>
);

// Renders a direct navigation link item inside the settings sidebar
const SettingsNavLink = ({ to, active, icon: Icon, label, onNavigate }) => (
  <SidebarMenuItem>
    <SidebarMenuButton
      isActive={active}
      tooltip={label}
      onClick={() => onNavigate(to)}
      className={cn(
        'group cursor-pointer rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
        active
          ? '!bg-primary/20 !text-sky-300 font-semibold border border-primary/40 shadow-xs hover:!bg-primary/25'
          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-white'
      )}
    >
      <Icon
        className={cn(
          'size-4.5 shrink-0 transition-colors',
          active ? 'text-sky-300' : 'text-sky-300/80 group-hover:text-white'
        )}
      />
      <span className="truncate">{label}</span>
    </SidebarMenuButton>
  </SidebarMenuItem>
);

// Renders an expandable settings navigation group matching Surokkha SettingsSidebar
const SettingsNavGroup = ({ group, open, active, currentFullUrl, onToggle, onNavigate }) => {
  const Icon = group.icon;

  return (
    <Collapsible open={open} onOpenChange={() => onToggle(group.id)} className="group/collapsible">
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={group.label}
          onClick={() => onToggle(group.id)}
          className={cn(
            'group w-full cursor-pointer justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
            active
              ? 'bg-primary/20 text-sky-300 font-semibold border border-primary/40'
              : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-white'
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Icon
              className={cn(
                'size-4.5 shrink-0',
                active ? 'text-sky-300' : 'text-sky-300/80 group-hover:text-white'
              )}
            />
            <span className="truncate">{group.label}</span>
          </div>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-sky-300/80 transition-transform duration-200 group-data-[collapsible=icon]:hidden',
              open && 'rotate-180'
            )}
          />
        </SidebarMenuButton>
        <CollapsibleContent>
          <SidebarMenuSub className="my-1.5 ml-5 space-y-1 border-l border-sky-400/25 pl-3">
            {group.subs.map((sub) => {
              const subActive = currentFullUrl === sub.to;
              return (
                <SidebarMenuSubItem key={sub.key}>
                  <SidebarMenuSubButton
                    isActive={subActive}
                    onClick={() => onNavigate(sub.to)}
                    className={cn(
                      'cursor-pointer rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
                      subActive
                        ? '!bg-white !text-black font-bold shadow-xs'
                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white'
                    )}
                  >
                    <span className="truncate">{sub.label}</span>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
};

// Standalone Settings Workspace sidebar ported from Surokkha.store
const SettingsSidebar = ({ onOpenLogoutConfirm }) => {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, setOpen, isMobile, setOpenMobile } = useSidebar();
  const isCollapsed = state === 'collapsed';

  const currentFullUrl = `${pathname}${search}`;
  const activeGroup = SETTINGS_GROUPS.find((g) => pathname.startsWith(g.matchPath))?.id || null;
  const [openMenu, setOpenMenu] = useState(activeGroup);

  useEffect(() => {
    if (isMobile && setOpenMobile) setOpenMobile(false);
    if (activeGroup) setOpenMenu(activeGroup);
  }, [pathname, isMobile, setOpenMobile, activeGroup]);

  const handleNavigate = (to) => {
    if (isCollapsed) setOpen(true);
    navigate(to);
    if (isMobile) setOpenMobile(false);
  };

  const handleToggleGroup = (id) => {
    if (!isMobile && isCollapsed) {
      setOpen(true);
      setOpenMenu(id);
      return;
    }
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  const renderGroup = (id) => {
    const group = SETTINGS_GROUPS.find((item) => item.id === id);
    if (!group) return null;
    return (
      <SettingsNavGroup
        key={group.id}
        group={group}
        open={openMenu === group.id}
        active={activeGroup === group.id}
        currentFullUrl={currentFullUrl}
        onToggle={handleToggleGroup}
        onNavigate={handleNavigate}
      />
    );
  };

  return (
    <SidebarPrimitive
      collapsible="icon"
      className="border-r border-sidebar-border bg-sidebar select-none transition-all duration-300 ease-in-out"
    >
      <SidebarHeader className="flex h-14 items-center justify-center border-b border-sidebar-border px-3">
        {isCollapsed ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-sky-400/50 bg-sidebar-accent text-sky-300 transition-all hover:border-sky-300 hover:text-white"
            title="Open Sidebar"
            aria-label="Open Sidebar"
          >
            <Menu className="size-4" />
          </button>
        ) : (
          <div className="flex w-full items-center justify-between px-1">
            <div
              onClick={() => handleNavigate('/admin')}
              className="flex cursor-pointer items-center gap-2.5 overflow-hidden"
            >
              <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white p-[3px]">
                <img src={logoImg} alt="Cares Bangladesh" className="h-full w-full object-contain" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-bold leading-tight text-sidebar-foreground">
                  Settings
                </span>
                <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-sky-200 uppercase">
                  Cares Workspace
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (isMobile) setOpenMobile(false);
              }}
              className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sidebar-border bg-sidebar-accent text-sky-300 hover:text-white"
              title="Close Sidebar"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent className="px-2.5 pb-4">
        <SidebarMenu className="gap-1">
          <li className="pt-3 pb-1">
            <Link
              to="/admin"
              title="Back to Dashboard"
              className="flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span className="group-data-[collapsible=icon]:hidden">Back to Dashboard</span>
            </Link>
          </li>

          <NavLabel>Business</NavLabel>
          <SettingsNavLink
            to="/admin/settings/business"
            active={pathname === '/admin/settings' || pathname.startsWith('/admin/settings/business')}
            icon={Building2}
            label="General Settings"
            onNavigate={handleNavigate}
          />

          <NavLabel>Store & Content</NavLabel>
          {renderGroup('cms')}
          {renderGroup('slider')}
          {renderGroup('seo')}
          <SettingsNavLink
            to="/admin/settings/templates"
            active={pathname.startsWith('/admin/settings/templates')}
            icon={Receipt}
            label="Invoice & Templates"
            onNavigate={handleNavigate}
          />
          <SettingsNavLink
            to="/admin/settings/admin-view/styles"
            active={pathname.startsWith('/admin/settings/admin-view/styles')}
            icon={Sparkles}
            label="Admin View Styles"
            onNavigate={handleNavigate}
          />

          <NavLabel>Marketing</NavLabel>
          {renderGroup('meta-pixel')}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        {!isCollapsed && (
          <div className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-sidebar-border bg-sidebar-accent px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-sky-300/40 bg-sky-500/30 text-xs font-bold text-white">
                {(user?.name || user?.email || 'A')[0].toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-bold text-sidebar-foreground">
                  {user?.name || user?.email?.split('@')[0] || 'Admin'}
                </span>
                <span className="truncate text-[10.5px] font-medium capitalize text-sky-200">
                  {user?.role || 'Admin'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenLogoutConfirm}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-500 bg-rose-600 text-white hover:bg-rose-700"
              title="Sign Out"
              aria-label="Logout"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        )}
      </SidebarFooter>
    </SidebarPrimitive>
  );
};

export default SettingsSidebar;
