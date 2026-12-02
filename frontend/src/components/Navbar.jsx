import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getHomePathForRole, ROLE_LABELS, ROLES, useAuth } from '../context/AuthContext.jsx';

export function Navbar({ onOpenPasswordModal }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const [isWide, setIsWide] = useState(true);
  const menuId = useId();

  useEffect(() => {
    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
      import('@oddbird/popover-polyfill').catch(() => {});
    }
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let wasWide = true;

    const measure = () => {
      const wasOpen = !wasWide && menu.matches(':popover-open');

      header.classList.add('is-measuring', 'is-wide');
      menu.removeAttribute('popover');

      const fits = inner.scrollWidth <= inner.clientWidth;
      wasWide = fits;
      setIsWide(fits);

      if (fits) {
        header.classList.add('is-wide');
        menu.removeAttribute('popover');
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch {
            // Ignore if popover cannot reopen immediately
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(menu);

    return () => observer.disconnect();
  }, [user]);

  const closeMenuPopover = () => {
    const menu = menuRef.current;
    if (menu && !isWide && typeof menu.hidePopover === 'function') {
      try {
        menu.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  };

  const handleLogout = async () => {
    closeMenuPopover();
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const homePath = getHomePathForRole(user.role);
  const navItems =
    user.role === ROLES.ADMIN
      ? [{ to: '/admin', label: 'Admin Dashboard' }]
      : user.role === ROLES.STORE_OWNER
        ? [{ to: '/owner', label: 'Owner Dashboard' }]
        : [{ to: '/stores', label: 'Browse Stores' }];

  return (
    <header ref={headerRef} className={`site-header ${isWide ? 'is-wide' : ''}`}>
      <div ref={innerRef} className="header-inner">
        <Link className="site-logo" to={homePath}>
          <span className="logo-mark" aria-hidden="true">
            S
          </span>
          <span>StorePulse</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            aria-controls={menuId}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
            <span>Menu</span>
          </button>

          <ul ref={menuRef} id={menuId} className="site-menu">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="nav-link"
                  aria-current={location.pathname === item.to ? 'page' : undefined}
                  onClick={closeMenuPopover}
                >
                  {item.label}
                </Link>
              </li>
            ))}

            <li>
              <div className="nav-user-chip">
                <span className="nav-user-name" title={user.name}>
                  {user.name}
                </span>
                <span className={`role-badge role-badge--${user.role}`}>
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            </li>

            <li>
              <button
                type="button"
                className="nav-action-btn"
                onClick={() => {
                  closeMenuPopover();
                  onOpenPasswordModal();
                }}
              >
                Update Password
              </button>
            </li>

            <li>
              <button type="button" className="btn btn--secondary btn--sm" onClick={handleLogout}>
                Log Out
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
