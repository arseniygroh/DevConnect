"use client";
import { useAuth } from "@/context/AuthContext";
import { ReactNode } from "react";
import { ClipLoader } from 'react-spinners';
import styles from "./AppShell.module.css";


export default function AppShell({children}: {children: ReactNode}) {
    const {loading} = useAuth();

    return (
        <>
            {children}
            {loading && (
                <div className={styles.loaderScreen} role="status" aria-live="polite">
                    <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                    <p className={styles.loaderText}>Launching DevConnect...</p>
                </div>
            )}
        </>
    );
}