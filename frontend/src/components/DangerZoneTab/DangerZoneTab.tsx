"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Modal from "@/components/Modal/Modal";
import styles from "./DangerZone.module.css";

export default function DangerZoneTab() {
    const {user, csrfToken, reHydrateUser} = useAuth();
    const router = useRouter();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [confirmText, setConfirmText] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const requiredPhrase = user?.username ?? "DELETE";
    const canDelete = confirmText === requiredPhrase && password.length > 0;

    function openModal() {
        setError("");
        setConfirmText("");
        setPassword("");
        setIsModalOpen(true);
    }

    function closeModal() {
        if (isDeleting) return;
        setIsModalOpen(false);
        setError("");
        setConfirmText("");
        setPassword("");
    }

    async function handleDeleteAccount(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!canDelete) return;

        setError("");
        setIsDeleting(true);

        try {
            const res = await fetch("http://localhost:5000/account", {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken,
                },
                body: JSON.stringify({password}),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setIsModalOpen(false);
            await reHydrateUser();
            router.replace("/");
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsDeleting(false);
        }
    }

    if (!user) return null;

    return (
        <section className={styles.root}>
            <h2>Danger Zone</h2>
            <div className={styles.card}>
                <div>
                    <h3>Delete account</h3>
                    <p>
                        Permanently delete your account, profile data, and all active
                        sessions. This action cannot be undone.
                    </p>
                </div>
                <button className={styles.dangerButton} type="button" onClick={openModal}>
                    Delete account
                </button>
            </div>
            <Modal
                isOpen={isModalOpen}
                title="Confirm account deletion"
                onClose={closeModal}
            >
                <div className={styles.modalContent}>
                    <p className={styles.modalText}>
                        This will permanently remove your account and sign you out on all
                        devices. Type <strong>{requiredPhrase}</strong> and enter your
                        current password to confirm.
                    </p>
                    {error && <p className={styles.error}>{error}</p>}
                    <form className={styles.form} onSubmit={handleDeleteAccount} action="">
                        <div>
                            <label htmlFor="confirm-phrase">
                                Type {requiredPhrase} to confirm
                            </label>
                            <input
                                id="confirm-phrase"
                                type="text"
                                value={confirmText}
                                onChange={e => setConfirmText(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="delete-password">Current password</label>
                            <input
                                id="delete-password"
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        <div className={styles.actions}>
                            <button type="button" className={styles.secondaryButton} onClick={closeModal} disabled={isDeleting}>
                                Cancel
                            </button>
                            <button type="submit" className={styles.dangerSolid} disabled={!canDelete || isDeleting}>
                                {isDeleting ? "Deleting..." : "Permanently delete account"}
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>
        </section>
    );
}