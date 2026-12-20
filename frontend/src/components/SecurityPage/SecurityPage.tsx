"use client";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";

export default function SecurityPage() {
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const {csrfToken} = useAuth();

    

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setSuccess("");

        const form = e.currentTarget;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        if (data.newPassword !== data.confirmPassword) {
            setError("Passwords do not match");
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
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div>
            {error && <p>{error}</p>}
            {success && <p>{success}</p>}
            <form onSubmit={handleSubmit}>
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

        </div>
    );
}