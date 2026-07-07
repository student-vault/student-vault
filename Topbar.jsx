import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, LogOut, Wifi, WifiOff, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { socket } from '../../lib/socket';

export function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const handleSearch = (e) => {
    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
      navigate(`/students?q=${encodeURIComponent(e.currentTarget.value.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-surface-border bg-white/95 px-4 backdrop-blur sm:px-6">
      <button onClick={onMenuClick} className="text-ink-500 lg:hidden">
        <Menu size={22} />
      </button>

      <div className="relative hidden flex-1 max-w-md sm:block">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
        />
        <input
          type="text"
          placeholder="Search students…  (Ctrl+K)"
          onKeyDown={handleSearch}
          className="w-full rounded-control border border-surface-border bg-surface-card py-2 pl-9 pr-3 text-sm placeholder:text-ink-400 focus:border-navy-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-500/20"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div
          className="flex items-center gap-1.5 rounded-full bg-surface-card px-2.5 py-1 text-xs text-ink-500"
          title={connected ? 'Live updates connected' : 'Reconnecting…'}
        >
          {connected ? (
            <Wifi size={13} className="text-success" />
          ) : (
            <WifiOff size={13} className="text-warning" />
          )}
          <span className="hidden sm:inline">{connected ? 'Live' : 'Reconnecting'}</span>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-control px-2 py-1.5 hover:bg-surface-card"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-50 text-navy-500">
              <UserIcon size={16} />
            </div>
            <span className="hidden text-sm font-medium text-ink-700 sm:block">
              {user?.fullName}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-control border border-surface-border bg-white py-1 shadow-popover animate-fade-in">
              <div className="border-b border-surface-border px-3 py-2">
                <p className="text-sm font-medium text-ink-900">{user?.fullName}</p>
                <p className="text-xs text-ink-500">{user?.role === 'ADMIN' ? 'Administrator' : 'Staff'}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger/5"
              >
                <LogOut size={15} /> Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
