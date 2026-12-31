import { useEffect, useState } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { Bell, LogOut, Menu, X } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { Avatar } from "../components/ui/Avatar";
import { ALL_ADMIN_NAV_ITEMS, findNavItemByPath } from "../config/navigation";
import { useAuthStore } from "../features/auth/store/authStore";
import styles from "./AdminLayout.module.css";

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [mobileOpen, setMobileOpen] = useState(false);

  const adminName = user?.name ?? "Admin User";
  const adminRole = user?.role === "admin" ? "Admin" : "User";
  const currentNav = findNavItemByPath(location.pathname);
  const todayLabel = format(new Date(), "EEE, d MMM");
  const contextLabel =
    currentNav?.label ??
    (location.pathname === "/design-system" ? "Design System" : "Console");

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleLogout = () => {
    void logout().then(() => {
      navigate("/login", { replace: true });
    });
  };

  const sidebarClasses = [
    styles.sidebar,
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
              W
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>WorkSphere</span>
              <span className={styles.brandSub}>Admin Console</span>
            </span>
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
          {ALL_ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.key}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [styles.navLink, isActive ? styles.navLinkActive : ""]
                    .filter(Boolean)
                    .join(" ")
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className={styles.sidebarProfile}>
          <Link
            to="/settings"
            className={styles.sidebarProfileLeft}
            onClick={() => setMobileOpen(false)}
          >
            <Avatar name={adminName} size="sm" />
            <span className={styles.sidebarProfileMeta}>
              <span className={styles.sidebarProfileName}>{adminName}</span>
              <span className={styles.sidebarProfileRole}>{adminRole}</span>
            </span>
          </Link>
          <button
            type="button"
            className={styles.logoutIconBtn}
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={17} />
          </button>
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
            <span className={styles.topbarMeta}>
              {todayLabel} · {contextLabel}
            </span>
          </div>

          <div className={styles.topbarRight}>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Notifications"
              onClick={() =>
                toast("Notifications panel will be connected in the next step.")
              }
            >
              <Bell size={17} />
              <span className={styles.unreadDot} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
