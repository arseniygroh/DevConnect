"use client";
import { useAuth } from "@/context/AuthContext";
import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";


export default function ResetPasswordPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const {csrfToken} = useAuth();
    const router = useRouter();
    const search = useSearchParams();
    const token = search.get("token");

    
    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        if (!token) return;

        e.preventDefault();
        setIsSubmitting(true);
        setError("");

        const form = e.currentTarget;

        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            if (data.password !== data.confirmPassword) {
                throw new Error("Passwords must match");
            }
        
            const res = await fetch(`http://localhost:5000/${token}`, {
                credentials: "include",
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: JSON.stringify(data),
            });

            const resData = await res.json();

            if (!res.ok) throw new Error(resData.error);

            form.reset();
            router.replace("/login");

        } catch(e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div>
            <div>
                <h1>Set new password</h1>
                <p>
                    Enter your new password below.
                </p>
                {error && <p>{error}</p>}
                <form onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="password">New Password</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            minLength={8}
                        />
                    </div>
                    <div>
                        <label htmlFor="confirmPassword">Confirm New Password</label>
                        <input
                            id="confirmPassword"
                            name="confirmPassword"
                            type="password"
                            required
                            minLength={8}
                        />
                    </div>
                    <button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Resetting..." : "Reset Password"}
                    </button>
                </form>
            </div>
        </div>
    );
}