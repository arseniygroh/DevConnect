"use client";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { DetailedSession } from "@/types";
import { Monitor, Smartphone, Tablet, Watch, Gamepad2, Tv, Cpu, CircleHelp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import styles from "./SecurityPage.module.css";

type ErrorObj = {
    password: string;
    session: string;
}

const deviceIcons: Record<string, LucideIcon> = {
    desktop: Monitor,
    mobile: Smartphone,
    tablet: Tablet,
    wearable: Watch,
    console: Gamepad2,
    smarttv: Tv,
    embedded: Cpu
};

function getDeviceLabel(session: DetailedSession) {
    const device = session.device.toLowerCase();

    const labels: Record<string, string> = {
        desktop: "Desktop",
        mobile: "Mobile device",
        tablet: "Tablet",
        wearable: "Wearable device",
        console: "Game console",
        smarttv: "Smart TV",
        embedded: "Embedded device"
    };

    return labels[device] || session.device;
}

function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unknown";
    }

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}

export default function SecurityPage() {
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [isDeletingSession, setIsDeletingSession] = useState<string | null>(null);
    const [isDeletingOthers, setIsDeletingOthers] = useState(false);

    const [sessions, setSessions] = useState<DetailedSession[]>([]);
    const [error, setError] = useState<ErrorObj>({password: "", session: ""});
    const [success, setSuccess] = useState("");

    const {csrfToken} = useAuth();

    useEffect(() => {
        let isMounted = true;

        async function fetchSessions() {
            setIsFetching(true);
            setError(prev => ({...prev, session: ""}));

            try {
                const res = await fetch("http://localhost:5000/sessions", {
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": csrfToken,
                    }
                });

                const resData = await res.json();

                if (!res.ok) throw new Error(resData.error);

                if (isMounted) {
                    setSessions(resData.sessions);
                }

            } catch(e: any) {
                if (isMounted) setError(prev => ({...prev, session: e.message}));
            } finally {
                if (isMounted) setIsFetching(false);
            }
        }

        fetchSessions();

        return () => {
            isMounted = false;
        };
    }, [csrfToken]);

    async function handleDeleteSession(sessionId: string) {
        if (!confirm("Are you sure you want to terminate this session?")) return;

        setIsDeletingSession(sessionId);
        setError(prev => ({...prev, session: ""}));

        try {
            const res = await fetch(`http://localhost:5000/sessions/${sessionId}`, {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                }
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);

            const newSessions = sessions.filter(s => s._id !== sessionId);
            setSessions(newSessions);

        } catch(e: any) {
            setError(prev => ({...prev, session: e.message}));
        } finally {
            setIsDeletingSession(null);
        }
    }

    async function handleDeleteSessions() {
        if (!confirm("Are you sure you want to terminate all other sessions?")) return;

        setIsDeletingOthers(true);
        setError(prev => ({...prev, session: ""}));

        try {
            const res = await fetch("http://localhost:5000/sessions", {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                }
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);

            const newSessions = sessions.filter(s => s.isCurrent);
            setSessions(newSessions);

        } catch(e: any) {
            setError(prev => ({...prev, session: e.message}));
        } finally {
            setIsDeletingOthers(false);
        }
    }


    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(prev => ({...prev, password: ""}));
        setSuccess("");

        const form = e.currentTarget;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        if (data.newPassword !== data.confirmPassword) {
            setError(prev => ({...prev, password: "Passwords do not match"}));
            return;
        }

        setIsSubmitting(true);

        try {
            const res = await fetch("http://localhost:5000/password", {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken,
                },
                body: JSON.stringify(data),
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);

            form.reset();
            setSuccess(resData.message);

        } catch (err: any) {
            setError(prev => ({...prev, password: err.message}));
        } finally {
            setIsSubmitting(false);
        }
    }

    const otherSessionsCount = sessions.filter(s => !s.isCurrent).length;

    return (
        <div className={styles.root}>
            {error.password && <p className={styles.error}>{error.password}</p>}
            {success && <p className={styles.success}>{success}</p>}
            
            <form className={styles.form} onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="currentPassword">Current password:</label>
                    <input
                        type={showCurrent ? "text" : "password"}
                        id="currentPassword"
                        name="currentPassword"
                        required
                    />
                    <button onClick={() => setShowCurrent((prev) => !prev)} type="button">
                        {showCurrent ? "Hide" : "Reveal"}
                    </button>
                </div>
                <div>
                    <label htmlFor="newPassword">New password:</label>
                    <input
                        type={showNew ? "text" : "password"}
                        id="newPassword"
                        name="newPassword"
                        required
                    />
                    <button onClick={() => setShowNew((prev) => !prev)} type="button">
                        {showNew ? "Hide" : "Reveal"}
                    </button>
                </div>
                <div>
                    <label htmlFor="confirmPassword">Confirm new password:</label>
                    <input
                        type={showConfirm ? "text" : "password"}
                        id="confirmPassword"
                        name="confirmPassword"
                        required
                    />
                    <button onClick={() => setShowConfirm((prev) => !prev)} type="button">
                        {showConfirm ? "Hide" : "Reveal"}
                    </button>
                </div>
                <button disabled={isSubmitting} type="submit">
                    {isSubmitting ? "Updating..." : "Update"}
                </button>
            </form>
            <section className={styles.sessionsSection}>
                <header className={styles.sessionsHeader}>
                    <div>
                        <h2>Active sessions</h2>
                        <p>Manage devices that are currently signed in to your account.</p>
                    </div>

                    {!isFetching && (
                        <span className={styles.sessionCount}>
                            {sessions.length} {sessions.length === 1 ? "session" : "sessions"}
                        </span>
                    )}
                </header>
                {error.session && <p className={styles.error}>{error.session}</p>}

                {isFetching ? (
                    <p>Loading sessions...</p>
                ) : sessions.length === 0 ? (
                    <p>No active sessions found.</p>
                ) : (
                    <>
                        <div className={styles.sessionList}>
                            {sessions.map(session => {
                                const DeviceIcon = deviceIcons[session.device.toLowerCase()] ?? CircleHelp;

                                const browser = [
                                    session.browser || "Unknown browser",
                                    session.browserVersion
                                ].filter(Boolean).join(" ");
                                
                                const os = [
                                    session.os || "Unknown OS",
                                    session.osVersion
                                ].filter(Boolean).join(" ");

                                return (
                                    <article key={session._id} className={styles.sessionCard}>
                                        <div className={styles.sessionMain}>
                                            <div className={styles.deviceIcon}>
                                                <DeviceIcon size={24} strokeWidth={1.8} />
                                            </div>
                                            <div className={styles.sessionInfo}>
                                                <div className={styles.sessionHeading}>
                                                    <h3>{getDeviceLabel(session)}</h3>

                                                    {session.isCurrent && (
                                                        <span className={styles.currentBadge}>
                                                            Current device
                                                        </span>
                                                    )}
                                                </div>
                                                <p className={styles.browserInfo}>
                                                    {browser} · {os}
                                                </p>
                                                <div className={styles.sessionDetails}>
                                                    <span>IP: {session.ip || "Unknown"}</span>
                                                    <span>Signed in: {formatDate(session.createdAt)}</span>
                                                    <span>Last active: {formatDate(session.lastActiveAt)}</span>
                                                </div>
                                            </div>
                                        </div>
                                        {!session.isCurrent && (
                                            <button
                                                type="button"
                                                className={styles.dangerButton}
                                                disabled={isDeletingSession !== null || isDeletingOthers}
                                                onClick={() => handleDeleteSession(session._id)}
                                            >
                                                {isDeletingSession === session._id ? "Revoking..." : "Revoke"}
                                            </button>
                                        )}
                                    </article>
                                );
                            })}
                        </div>

                        {otherSessionsCount > 0 && (
                            <div className={styles.sessionsFooter}>
                                <p>
                                    You can terminate all other sessions while keeping this device signed in.
                                </p>
                                <button
                                    type="button"
                                    className={styles.dangerButton}
                                    disabled={isDeletingOthers || isDeletingSession !== null}
                                    onClick={handleDeleteSessions}
                                >
                                    {isDeletingOthers ? "Signing out..." : "Sign out all other sessions"}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
