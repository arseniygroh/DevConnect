"use client";
import { useAuth } from "@/context/AuthContext";
import { ReactNode, useState, useCallback } from "react";
import { ClipLoader } from 'react-spinners';
import styles from "./AppShell.module.css";
import Header from "../Header/Header";
import Sidebar from "../Sidebar/Sidebar";


export default function AppShell({children}: {children: ReactNode}) {
    const {loading, user} = useAuth();

    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);
    const toggleSidebar = useCallback(() => setOpen(prev => !prev), []);

    return (
        <>
            {loading ? (
                <div className={styles.loaderScreen} role="status" aria-live="polite">
                    <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                    <p className={styles.loaderText}>Launching DevConnect...</p>
                </div>
            ) : (
                <>
                <Header onToggleSidebar={toggleSidebar} />
                {user && <Sidebar open={open} onClose={close} />}
                <main>{children}</main>
                </>
            )}
        </>
    );
}