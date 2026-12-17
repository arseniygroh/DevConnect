"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Compass, LayoutDashboard, Plus, UsersRound, Code } from 'lucide-react';
import styles from './Sidebar.module.css';

const links = [
    { 
        href: '/dashboard', 
        label: 'Dashboard', 
        Icon: LayoutDashboard 
    },
    { 
        href: '/explore', 
        label: 'Explore Projects', 
        Icon: Compass 
    },
    { 
        href: '/developers', 
        label: 'Developers', 
        Icon: Code 
    },
    { 
        href: '/teams', 
        label: 'My Teams', 
        Icon: UsersRound 
    },
];

const projects = [{id: '1', name: 'DevConnect', color: '#22c55e'}]; // TODO

type Props = { 
    open: boolean; 
    onClose: () => void 
};

export default function Sidebar({open, onClose}: Props) {
    const pathname = usePathname();

    useEffect(() => {
        if (!open) return;

        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);

        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    const linkClass = (href: string) => pathname.startsWith(href) ? `${styles.link} ${styles.active}` : styles.link;

    return (
        <>
            <div className={`${styles.backdrop} ${open ? styles.visible : ''}`} onClick={onClose} />
            <aside className={`${styles.sidebar} ${open ? styles.open : ''}`} inert={!open}>
                <nav>
                    {links.map(({href, label, Icon}) => (
                        <Link key={href} href={href} className={linkClass(href)} onClick={onClose}>
                            <Icon size={18} /> {label}
                        </Link>
                    ))}
                </nav>
                <details open>
                    <summary className={styles.summary}>My Projects</summary>
                    {projects.map((p) => (
                        <Link key={p.id} href={`/projects/${p.id}`} className={linkClass(`/projects/${p.id}`)} onClick={onClose}>
                            <span className={styles.dot} style={{background: p.color}} /> {p.name}
                        </Link>
                    ))}
                    <Link href="/projects/new" className={styles.link} onClick={onClose}>
                        <Plus size={18} /> New project
                    </Link>
                </details>
            </aside>
        </>
    );
}