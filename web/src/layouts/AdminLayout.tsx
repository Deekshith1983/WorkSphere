import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Palette,
  Settings,
  User,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { DropdownMenu } from "../components/feedback/Menu";
import { Avatar } from "../components/ui/Avatar";
import { Tooltip } from "../components/ui/Tooltip";
import { ADMIN_NAV_GROUPS, findNavItemByPath } from "../config/navigation";
import { useAuthStore } from "../features/auth/store/authStore";
import styles from "./AdminLayout.module.css";

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const adminName = user?.name ?? "Admin User";
  const adminRole = user?.role === "admin" ? "Administrator" : "User";

  const [collapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = findNavItemByPath(location.pathname);
  const pageTitle =
    currentNav?.label ??
    (location.pathname === "/design-system" ? "Design System" : "WorkSphere Admin");

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const sidebarClasses = [
    styles.sidebar,
    collapsed ? styles.sidebarCollapsed : "",
    mobileOpen ? styles.sidebarOpen : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.shell}>
      {mobileOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={sidebarClasses} aria-label="Main navigation">
        <div className={styles.brandRow}>
          <Link
            to="/dashboard"
            className={styles.brandLink}
            onClick={() => setMobileOpen(false)}
          >
            <span className={styles.brandMark} aria-hidden="true">
              WS
            </span>
            {!collapsed && <span>WorkSphere</span>}
          </Link>

          

          <button
            type="button"
            className={styles.mobileCloseBtn}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className={styles.navScroll}>
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className={styles.navGroup}>
              {!collapsed && (
                <span className={styles.groupLabel}>{group.label}</span>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const linkEl = (
                  <NavLink
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      [
                        styles.navLink,
                        isActive ? styles.navLinkActive : "",
                        collapsed ? styles.navLinkCollapsed : "",
                      ]
                        .filter(Boolean)
                        .join(" ")
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                );

                return collapsed ? (
                  <Tooltip key={item.key} content={item.label}>
                    {linkEl}
                  </Tooltip>
                ) : (
                  <div key={item.key}>{linkEl}</div>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          {collapsed ? "v1.0" : "WorkSphere Admin Console · v1.0"}
        </div>
      </aside>

      <div className={styles.mainWrap}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuToggle}
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <span className={styles.topbarContext}>{pageTitle}</span>
          </div>

          <div className={styles.topbarRight}>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Notifications (unread alerts)"
              onClick={() =>
                toast("Notifications panel will be connected in the next step.")
              }
            >
              <Bell size={18} />
              <span className={styles.unreadDot} aria-hidden="true" />
            </button>

            <DropdownMenu
              trigger={
                <button
                  type="button"
                  className={styles.profileTrigger}
                  aria-label="Admin account menu"
                >
                  <Avatar name={adminName} size="sm" />
                  <span className={styles.profileMeta}>
                    <span className={styles.profileName}>{adminName}</span>
                    <span className={styles.profileRole}>{adminRole}</span>
                  </span>
                  <ChevronDown size={14} color="var(--color-text-secondary)" />
                </button>
              }
              items={[
                {
                  key: "profile",
                  label: "Profile",
                  icon: <User size={15} />,
                  onSelect: () => navigate("/settings"),
                },
                {
                  key: "settings",
                  label: "Settings",
                  icon: <Settings size={15} />,
                  onSelect: () => navigate("/settings"),
                },
                {
                  key: "design-system",
                  label: "Design System",
                  icon: <Palette size={15} />,
                  onSelect: () => navigate("/design-system"),
                },
                {
                  key: "logout",
                  label: "Log out",
                  icon: <LogOut size={15} />,
                  danger: true,
                  onSelect: () => {
                    void logout().then(() => {
                      navigate("/login", { replace: true });
                    });
                  },
                },
              ]}
            />
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
