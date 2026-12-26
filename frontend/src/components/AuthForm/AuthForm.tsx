"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from 'next/navigation';
import { FormEvent, TouchEvent, useRef, useState } from "react";
import styles from "./AuthForm.module.css";

export default function AuthForm({isLogin}: {isLogin: boolean}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const {reHydrateUser, csrfToken} = useAuth();
    const router = useRouter();
    const emailRef = useRef<HTMLInputElement>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        const url = `http://localhost:5000/${isLogin ? "login" : "register"}`;
        const form = e.target as HTMLFormElement;
        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            if (!isLogin && data.password !== data.confirmPassword) {
                throw new Error("Passwords do not match");
            }
            
            const res = await fetch(url, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-CSRF-Token": csrfToken
                },
                credentials: "include",
                body: JSON.stringify(data),
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error || "Something went wrong");

            alert(resData.message);
            form.reset();
            if (isLogin) {
                await reHydrateUser();
                router.push("/");
            } else {
                router.push("/login");
            }
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleForgotPassword(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
        setIsSubmitting(true);

        const email = emailRef.current?.value;
        if (email?.trim().length === 0) {
            setError("To reset a pasword you must provide your email");
            setIsSubmitting(false);
            return;
        }

        try {
            const res = await fetch("http://localhost:5000/forgot-password", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: JSON.stringify({email})
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);

        } catch(e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={styles.wrapper}>
            {error.trim().length > 0 && <p className={styles.error}>{error}</p>}
            <form action="" method="POST" onSubmit={handleSubmit}>
                {!isLogin && (
                    <div>
                        <label htmlFor="username">Username:</label>
                        <input type="text" id="username" name="username" required />
                    </div>
                )}
                <div>
                    <label htmlFor="email">Email:</label>
                    <input ref={emailRef} type="email" id="email" name="email" required />
                </div>
                <div>
                    <label htmlFor="password">Password:</label>
                    <input type="password" id="password" name="password" required />
                </div>
                {!isLogin && (
                    <div>
                        <label htmlFor="confirmPassword">Confirm password:</label>
                        <input type="password" id="confirmPassword" name="confirmPassword" required />
                    </div>
                )}
                <button disabled={isSubmitting} type="submit">{isLogin ? "Log in" : "Sign up"}</button>
            </form>
            {isLogin && <button onClick={handleForgotPassword} disabled={isSubmitting} type="button">Forgot password ?</button>}
        </div>
    )
}