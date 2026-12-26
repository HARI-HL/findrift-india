import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, Shield, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const linkClass = ({ isActive }) =>
    `text-[13px] px-3 py-1.5 rounded-md transition-all ${
      isActive
        ? "bg-[#191D26] text-white font-medium border border-[#252A36]"
        : "text-[#848C9B] hover:text-[#E8EAEE] border border-transparent"
    }`;

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#E8EAEE]">
      <header className="sticky top-0 z-30 border-b border-[#1A1E27] bg-[#090A0D]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-[5px] bg-[#E8EAEE] text-[#090A0D] flex items-center justify-center font-mono font-bold text-[10px]">
                FD
              </div>
              <span className="font-medium text-[13.5px] tracking-[-0.01em] text-white">
                FinDrift India
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/overview" className={linkClass}>
                Overview
              </NavLink>
              <NavLink to="/audit" className={linkClass}>
                Drift Audit
              </NavLink>
              {user?.role === "admin" && (
                <NavLink to="/admin" className={linkClass}>
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Admin
                  </span>
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3.5">
            <span className="text-[11.5px] font-mono text-[#7C8494]">
              {user?.email}
              <span className="ml-1.5 text-[#525A68]">({user?.role})</span>
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-[12px] text-[#8E96A4] hover:text-white border border-[#1E222B] hover:border-[#2E3442] rounded-md px-2.5 py-1.5 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden p-1.5 rounded-md border border-[#1E222B] text-[#9CA3AF] hover:text-white"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-[#1A1E27] bg-[#0B0D12] px-4 py-3 space-y-2 animate-fade-up">
            <div className="flex flex-col gap-1">
              <NavLink
                to="/overview"
                onClick={() => setMenuOpen(false)}
                className={linkClass}
              >
                Overview
              </NavLink>
              <NavLink
                to="/audit"
                onClick={() => setMenuOpen(false)}
                className={linkClass}
              >
                Drift Audit
              </NavLink>
              {user?.role === "admin" && (
                <NavLink
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                  className={linkClass}
                >
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Admin
                  </span>
                </NavLink>
              )}
            </div>
            <div className="pt-2 border-t border-[#1A1E27] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#7C8494] truncate max-w-[65%]">
                {user?.email}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-[12px] text-[#E8EAEE] border border-[#242934] rounded-md px-2.5 py-1"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
