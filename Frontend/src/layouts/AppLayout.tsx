import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PackageCheck,
  Plus,
  RotateCcw,
  Star,
  Tags,
  Truck,
  UserRound,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/ui";
import { USE_MOCK } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import { resetMockData } from "@/mock/adapter";

type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }>; soon?: boolean; end?: boolean };

const NAV: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { to: "/app/repairs", label: "My repairs", icon: Wrench, end: true },
    { to: "/app/repairs/new", label: "Book a repair", icon: Plus },
    { to: "/app/invoices", label: "Invoices", icon: FileText },
    { to: "/app/assistant", label: "Repair assistant", icon: Bot, soon: true },
  ],
  TECHNICIAN: [
    { to: "/app/jobs", label: "My jobs", icon: ClipboardList },
    { to: "/app/assistant", label: "Repair assistant", icon: Bot, soon: true },
  ],
  STAFF: [
    { to: "/app/pickups", label: "Pickups", icon: PackageCheck },
    { to: "/app/deliveries", label: "Deliveries", icon: Truck },
  ],
  ADMIN: [
    { to: "/app/overview", label: "Overview", icon: LayoutDashboard },
    { to: "/app/bookings", label: "Bookings", icon: ListChecks },
    { to: "/app/users", label: "Users", icon: Users },
    { to: "/app/invoices", label: "Invoices", icon: FileText },
    { to: "/app/reviews", label: "Reviews", icon: Star },
    { to: "/app/categories", label: "Device categories", icon: Tags },
  ],
};

export function AppLayout() {
  const { user, ready } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop sidebar */}
      <aside className="board-texture sticky top-0 hidden h-dvh flex-col lg:flex">
        <Sidebar role={user.role} />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="board-texture sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        <Logo dark />
        <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg text-paper hover:bg-paper/10" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-board-950/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="board-texture absolute inset-y-0 left-0 flex w-[280px] flex-col"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
            >
              <button onClick={() => setOpen(false)} className="absolute top-4 right-3 grid size-9 place-items-center rounded-lg text-paper hover:bg-paper/10" aria-label="Close menu">
                <X className="size-5" />
              </button>
              <Sidebar role={user.role} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="min-w-0 px-4 pt-6 pb-16 sm:px-8 lg:px-12 lg:pt-10">
        <div className="mx-auto max-w-[1160px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function Sidebar({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  return (
    <>
      <div className="px-5 pt-6 pb-8">
        <Logo dark />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Main">
        {NAV[role].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              clsx(
                "relative flex h-10 items-center gap-3 rounded-lg px-3 text-[14.5px] font-medium transition-colors",
                isActive ? "text-paper" : "text-paper/65 hover:bg-paper/[0.06] hover:text-paper",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg bg-paper/[0.09]" transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}>
                    <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-copper" />
                  </motion.span>
                )}
                <item.icon className={clsx("relative size-[18px]", isActive && "text-copper")} />
                <span className="relative flex-1">{item.label}</span>
                {item.soon && <span className="relative rounded-full border border-paper/20 px-1.5 text-[10.5px] text-paper/60">Soon</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {USE_MOCK && (
        <div className="mx-3 mb-3 rounded-xl border border-copper/25 bg-board-900/60 p-3 text-[12.5px] text-paper/70">
          <p>
            <span className="font-semibold text-copper-300">Demo data.</span> This build uses a mock API with the same rules as the backend.
          </p>
          <button
            onClick={() => {
              resetMockData();
              qc.invalidateQueries();
              toast.success("Demo data reset");
            }}
            className="mt-2 inline-flex items-center gap-1.5 font-semibold text-paper hover:text-copper-300"
          >
            <RotateCcw className="size-3.5" /> Reset demo data
          </button>
        </div>
      )}

      <div className="border-t border-paper/10 p-3">
        <NavLink
          to="/app/profile"
          className={({ isActive }) => clsx("flex items-center gap-3 rounded-lg p-2 transition-colors", isActive ? "bg-paper/[0.09]" : "hover:bg-paper/[0.06]")}
        >
          <Avatar name={user?.name} size={36} className="bg-copper text-board-950" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-paper">{user?.name}</span>
            <span className="block text-[12px] text-paper/55">{ROLE_LABEL[role]}</span>
          </span>
          <UserRound className="size-4 text-paper/40" />
        </NavLink>
        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="mt-1 flex h-9 w-full items-center gap-3 rounded-lg px-3 text-[13.5px] text-paper/60 hover:bg-paper/[0.06] hover:text-paper"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </>
  );
}
