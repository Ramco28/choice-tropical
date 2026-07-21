import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

const mainNav = [
  { to: "/", label: "Dashboard", icon: "📊" },
  { to: "/products", label: "Products", icon: "📦" },
  { to: "/sales", label: "Sales", icon: "💰" },
  { to: "/stock", label: "Stock", icon: "📋" },
];

const moreNav = [
  { to: "/customers", label: "Customers", icon: "👥" },
  { to: "/suppliers", label: "Suppliers", icon: "🚚" },
  { to: "/reports", label: "Reports", icon: "📈" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isOwner = user?.role === "owner";

  return (
    <>
      {/* Top bar */}
      <nav className="bg-primary text-white">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-bold text-lg">Choice Tropical</span>
          <div className="flex items-center gap-2">
            <span className="text-sm opacity-80 hidden sm:inline">
              {user?.username} ({user?.role})
            </span>
            <button
              onClick={handleLogout}
              className="text-sm bg-white/20 rounded px-3 py-1.5 active:bg-white/30"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Bottom nav — mobile primary, desktop also visible */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex items-center justify-around max-w-5xl mx-auto">
          {mainNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex flex-col items-center py-2 px-2 text-xs font-medium min-w-[64px] transition-colors ${
                  isActive ? "text-primary" : "text-gray-500"
                }`
              }
            >
              <span className="text-xl mb-0.5">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <button
            onClick={() => setMoreOpen(!moreOpen)}
            className={`flex flex-col items-center py-2 px-2 text-xs font-medium min-w-[64px] transition-colors ${
              moreOpen ? "text-primary" : "text-gray-500"
            }`}
          >
            <span className="text-xl mb-0.5">⋯</span>
            More
          </button>
        </div>
      </div>

      {/* More menu slide-up */}
      {moreOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setMoreOpen(false)}
          />
          <div className="fixed bottom-16 left-0 right-0 bg-white border-t border-gray-200 rounded-t-xl z-50 shadow-lg max-w-5xl mx-auto">
            <div className="grid grid-cols-2 gap-1 p-3">
              {moreNav
                .filter((item) => item.to !== "/settings" || isOwner)
                .map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-gray-700 active:bg-gray-100"
                      }`
                    }
                  >
                    <span className="text-xl">{item.icon}</span>
                    {item.label}
                  </NavLink>
                ))}
            </div>
          </div>
        </>
      )}

      {/* Spacer for bottom nav */}
      <div className="h-16" />
    </>
  );
}
