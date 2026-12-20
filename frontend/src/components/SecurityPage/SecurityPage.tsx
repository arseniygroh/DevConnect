"use client";
import { useAuth } from "@/context/AuthContext";
import { ClipLoader } from 'react-spinners';
import { useEffect, useState } from "react";

export default function SecurityPage() {
    const [showCurrent, setShowCurrent] = useState(false);
    const [current, setCurrent] = useState("");
    const [isFetching, setIsFetching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    const loading = isFetching || isSubmitting;

    const {user, csrfToken} = useAuth();

    useEffect(() => {
        async function fetchCurrentPassword() {
            setIsFetching(true);
            setError("");

            try {
                const res = await fetch(`http://localhost:5000/${user!._id}`, {
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": csrfToken
                    }
                });
                const resData = await res.json();

                if (!res.ok) throw new Error(resData.error);

                setCurrent(resData.password);

            } catch(e: any) {
                setError(e.message);
            } finally {
                setIsFetching(false);
            }
        }
        fetchCurrentPassword();
    }, []);

    if (error) {
        return (
            <div>
                <h3>Error Occured!</h3>
                <p>{error}</p>
            </div>
        )
    }

    if (loading) {
        return (
            <div role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Processing request...</p>
            </div>
        );
    }

    return (
        <div>
            <form action="">
                <div>
                    <div>
                        <label htmlFor="currentPassword">Current password:</label>
                        <input type={showCurrent ? "text" : "password"} defaultValue={current} name="currentPassword" id="currentPassword" required />
                        <button onClick={() => setShowCurrent(prev => !prev)} type="button">Reveal password</button>
                    </div>
                </div>
                <div>
                    <label htmlFor="newPassword">New password:</label>
                    <input type="password" name="newPassword" id="newPassword" required />
                </div>
                <div>
                    <label htmlFor="confirmPassword">Confirm new password:</label>
                    <input type="password" name="confirmPassword" id="confirmPassword" required />
                </div>
                <button disabled={isSubmitting} type="submit">{isSubmitting ? "Updating..." : "Update"}</button>
            </form>
        </div>
    )
}