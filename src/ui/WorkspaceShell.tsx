'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useState, type ReactNode} from 'react';
import {BrandMark, Icon} from './Icons';
import {MemberControls} from './MemberControls';

const links = [
  {href: '/dashboard', label: 'Dashboard', icon: 'dashboard' as const},
  {href: '/projects/new', label: 'Create video', icon: 'video' as const},
  {href: '/settings', label: 'Settings', icon: 'settings' as const},
];

export function WorkspaceShell({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = links.find(link => pathname === link.href || (pathname === '/' && link.href === '/dashboard'));
  if (pathname === '/sign-in') return <>{children}</>;
  return <div className="workspace">
    <div className="mobile-bar">
      <Link href="/dashboard" className="brand" onClick={() => setMenuOpen(false)}><BrandMark/><span>Clipzen</span></Link>
      <button className="menu-button" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="workspace-nav" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'}/></button>
    </div>
    <aside className={'sidebar' + (menuOpen ? ' open' : '')}>
      <Link href="/dashboard" className="brand desktop-brand"><BrandMark/><span>Clipzen</span></Link>
      <div className="sidebar-label">Workspace</div>
      <nav id="workspace-nav" aria-label="Workspace navigation">
        {links.map(link => <Link key={link.href} href={link.href} className={'nav-link' + (current?.href === link.href ? ' active' : '')} aria-current={current?.href === link.href ? 'page' : undefined} onClick={() => setMenuOpen(false)}><Icon name={link.icon}/><span>{link.label}</span></Link>)}
      </nav>
      <div className="sidebar-footer"><div className="workspace-avatar"><Icon name="layers"/></div><div><strong>Clipzen Studio</strong><small>Internal workspace</small></div></div>
    </aside>
    <main className="main-area">
      <div className="topbar"><span>Workspace <span className="crumb-separator">/</span> <strong>{current?.label ?? 'Dashboard'}</strong></span><div className="topbar-actions"><span className="studio-indicator"><i/> Studio</span><MemberControls/></div></div>
      <div className="page-content">{children}</div>
    </main>
  </div>;
}
