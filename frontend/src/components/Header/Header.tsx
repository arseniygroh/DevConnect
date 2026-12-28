'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bell, Menu, MessageSquare, Plus, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import styles from './Header.module.css';
import Image from 'next/image';
import { User } from '@/types';

const titles: Record<string, string> = {
    dashboard: 'Dashboard',
    explore: 'Explore Projects',
    developers: 'Developers',
    teams: 'Teams',
    messages: 'Messages',
    profile: 'My Profile',
    settings: 'Settings',
    notifications: 'Notifications',
    search: "Search"
};



export default function Header({onToggleSidebar}: {onToggleSidebar?: () => void}) {
    const {user, logout} = useAuth();
    const pathname = usePathname();

    if (!user) {
        return (
            <header className={styles.header}>
                <Link href="/" className={styles.logo}>DevConnect</Link>
                <nav className={styles.guestNav}>
                    <Link href="/explore">Explore Projects</Link>
                    <Link href="/developers">Developers</Link>
                    <Link href="/teams">Teams</Link>
                </nav>
                <div className={styles.actions}>
                    <Link href="/login">Log in</Link>
                    <Link href="/register" className={styles.primary}>Sign up</Link>
                </div>
            </header>
        );
    }

    const section = pathname.split('/')[1];

    return (
        <header className={styles.header}>
            <div className={styles.left}>
                <button className={styles.icon} onClick={onToggleSidebar}>
                    <Menu size={20} />
                </button>
                <span className={styles.title}>{titles[section] ?? 'DevConnect'}</span>
            </div>
            <SearchBar />
            <div className={styles.actions}>
                <Link href="/projects/new" className={styles.primary} aria-label="New project">
                    <Plus size={16} /> <span className={styles.label}>New</span>
                </Link>
                <Link href="/messages" className={styles.icon} aria-label="Messages">
                    <MessageSquare size={20} />
                </Link>
                <Link href="/notifications" className={styles.icon} aria-label="Notifications">
                    <Bell size={20} />
                </Link>
                <UserMenu key={pathname} user={user} onLogout={logout} />
            </div>
        </header>
    );
}

function SearchBar() {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const q = inputRef.current?.value.trim();
        if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
    };

    return (
        <form className={styles.search} onSubmit={submit} role="search">
            <Search size={16} />
            <input ref={inputRef} placeholder="Search projects, developers, tasks" />
        </form>
    );
}

function UserMenu({user, onLogout}: {user: User; onLogout: () => void}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('pointerdown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div className={styles.menuWrap} ref={ref}>
            <button className={styles.avatar} onClick={() => setOpen(prev => !prev)}>
                <Image src={user.profile.avatar ? `http://localhost:5000/${user.profile.avatar}` : "/avatars/default-avatar.jpg"} unoptimized width={48} height={48} alt={user.username} />
            </button>
            {open && (
                <div className={styles.menu}>
                    <Link href="/profile">My Profile</Link>
                    <Link href="/settings">Settings</Link>
                    <button onClick={onLogout}>Log out</button>
                </div>
            )}
        </div>
    );
}