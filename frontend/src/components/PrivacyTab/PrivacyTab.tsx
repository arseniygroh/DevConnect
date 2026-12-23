"use client";
import { useAuth } from "@/context/AuthContext";
import { PrivacySettings } from "@/types";
import { ClipLoader } from 'react-spinners';
import { useEffect, useState } from "react";
import styles from "./PrivacySettings.module.css";

const initial: PrivacySettings = {
    incognito: false,
    profileViewedBy: "everyone",
    emailVisibleBy: "everyone",
    onlineStatus: true,
    messagedBy: "everyone",
    isInvitable: true,
};

export default function PrivacyTab() {
    const {csrfToken} = useAuth();
    const [privacy, setPrivacy] = useState<PrivacySettings>(initial);
    const [isFetching, setIsFetching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchPrivacySettings() {
            setIsFetching(true);
            setError("");

            try {
                const res = await fetch("http://localhost:5000/settings/privacy", {
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": csrfToken,
                    }
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.error);

                setPrivacy(data.privacySettings || initial);

            } catch(e: any) {
                setError(e.message);
            } finally {
                setIsFetching(false);
            }
        }
        fetchPrivacySettings();
    }, [csrfToken]);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const formData = new FormData(e.currentTarget);
            const rawData = Object.fromEntries(formData);

            const payload = {
                ...rawData,
                incognito: formData.has("incognito"),
                onlineStatus: formData.has("onlineStatus"),
                isInvitable: formData.has("isInvitable"),
            };

            const res = await fetch("http://localhost:5000/settings/privacy", {
                method: "PUT",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            alert(data.message);

        } catch(err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }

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
            <form className={styles.form} onSubmit={handleSubmit} action="">
                <div>
                    <h3>Discoverability</h3>
                    <div>
                        <label htmlFor="incognito">Incognito Mode:</label>
                        <input type="checkbox" name="incognito" id="incognito" defaultChecked={privacy.incognito} />
                    </div>
                    <div>
                        <label htmlFor="profileViewedBy">Who can view my profile:</label>
                        <select defaultValue={privacy.profileViewedBy} name="profileViewedBy" id="profileViewedBy">
                            <option value="everyone">Everyone</option>
                            <option value="devconnectMembers">DevConnect members only</option>
                            <option value="teammates">Teammates only</option>
                        </select>
                    </div>
                </div>
                <div>
                    <h3>Contact & Profile Info</h3>
                    <div>
                        <label htmlFor="emailVisibleBy">Email visibility:</label>
                        <select defaultValue={privacy.emailVisibleBy} name="emailVisibleBy" id="emailVisibleBy">
                            <option value="everyone">Everyone</option>
                            <option value="hidden">Hidden</option>
                            <option value="teammates">Teammates only</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="onlineStatus">Show online status:</label>
                        <input type="checkbox" name="onlineStatus" id="onlineStatus" defaultChecked={privacy.onlineStatus} />
                    </div>
                </div>
                <div>
                    <h3>Interactions & Invites</h3>
                    <div>
                        <label htmlFor="messagedBy">Who can message me:</label>
                        <select defaultValue={privacy.messagedBy} name="messagedBy" id="messagedBy">
                            <option value="everyone">Everyone</option>
                            <option value="teammates">Teammates only</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="isInvitable">Can I be invited to projects/teams:</label>
                        <input type="checkbox" name="isInvitable" id="isInvitable" defaultChecked={privacy.isInvitable} />
                    </div>
                </div>
                <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Updating..." : "Update"}</button>
            </form>
        </div>
    )
}