"use client";
import { useAuth } from "@/context/AuthContext";
import { NotificationsSettings } from "@/types";
import { useEffect, useState } from "react";
import { ClipLoader } from 'react-spinners';
import styles from "./NotificationsSettings.module.css";

const initial: NotificationsSettings = {
    messagesAndMentions: true,
    projectsAndTeams: true,
    tasks: true,
    deliveryPreference: "in-app",
    doNotDisturb: false,
}

export default function NotificationsSettingsTab() {
    const [notifications, setNotifications] = useState<NotificationsSettings>(initial);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState("");
    const {csrfToken} = useAuth();

    console.log(notifications);

    useEffect(() => {
        setIsFetching(true);
        setError("");

        async function fetchUserNotifications() {
            try {
                const res = await fetch("http://localhost:5000/settings/notifications", {
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": csrfToken,
                    }
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.error);

                setNotifications(data.notificationsSettings || initial);
                
            } catch(e: any) {
                setError(e.message);
            } finally {
                setIsFetching(false);
            }
        }
        fetchUserNotifications();
    }, [csrfToken]);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsSubmitting(true);
        setError("");

        try {
            const res = await fetch("http://localhost:5000/settings/notifications", {
                method: "PUT",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(notifications)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            alert(data.message);
        } catch(e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleInputChange(prop: keyof NotificationsSettings, val: boolean | string) {
        if (prop === "doNotDisturb") {
            if (val === true) {
                setNotifications({
                    messagesAndMentions: false,
                    projectsAndTeams: false,
                    tasks: false,
                    deliveryPreference: "muted",
                    doNotDisturb: true,
                });
            } else {
                setNotifications(initial);
            }
            return;
        }
    
        setNotifications(prev => ({
            ...prev,
            [prop]: val,
            doNotDisturb: false,
        }));
    }

    if (isFetching) {
        return (
            <div className={styles.loading} role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Fetching settings...</p>
            </div>
        )
    }

    return (
        <div className={styles.root}>
            {error && <p className={styles.error}>{error}</p>}
            <form className={styles.form} onSubmit={handleSubmit}>
                <div>
                    <h3>Activity Toggles</h3>
                    <div>
                        <label htmlFor="messagesAndMentions">Messages & Mentions</label>
                        <input 
                            type="checkbox" 
                            name="messagesAndMentions" 
                            id="messagesAndMentions" 
                            checked={notifications.messagesAndMentions} 
                            onChange={(e) => handleInputChange(e.target.name as keyof NotificationsSettings, e.target.checked)}
                        />
                    </div>
                    <div>
                        <label htmlFor="projectsAndTeams">Projects & Teams</label>
                        <input 
                            type="checkbox" 
                            name="projectsAndTeams" 
                            id="projectsAndTeams" 
                            checked={notifications.projectsAndTeams} 
                            onChange={(e) => handleInputChange(e.target.name as keyof NotificationsSettings, e.target.checked)}
                        />
                    </div>
                    <div>
                        <label htmlFor="tasks">Tasks</label>
                        <input 
                            type="checkbox" 
                            name="tasks" 
                            id="tasks" 
                            checked={notifications.tasks}
                            onChange={(e) => handleInputChange(e.target.name as keyof NotificationsSettings, e.target.checked)} 
                        />
                    </div>
                </div>
                <div>
                    <h3>Delivery Preferences</h3>
                    <select 
                        name="deliveryPreference" 
                        id="deliveryPreference" 
                        value={notifications.deliveryPreference}
                        onChange={(e) => handleInputChange(e.target.name as keyof NotificationsSettings, e.target.value)} 
                    >
                        <option value="in-app">In-app</option>
                        <option value="email">Email</option>
                        <option value="muted">Muted</option>
                    </select>
                </div>
                <div>
                    <div>
                        <label htmlFor="doNotDisturb">Do Not Disturb</label>
                        <input 
                            type="checkbox" 
                            name="doNotDisturb" 
                            id="doNotDisturb" 
                            checked={notifications.doNotDisturb} 
                            onChange={(e) => handleInputChange(e.target.name as keyof NotificationsSettings, e.target.checked)}
                        />
                    </div>
                </div>
                <button disabled={isSubmitting} type="submit">{isSubmitting ? "Updating..." : "Update"}</button>
            </form>
        </div>
    )
}