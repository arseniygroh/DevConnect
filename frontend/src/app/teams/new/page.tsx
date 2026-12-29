"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import TeamForm from "@/components/TeamForm/TeamForm";

export default function CreateTeamPage() {
    const {user, csrfToken} = useAuth();
    const router = useRouter();
    const queryClient = useQueryClient();
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!user) throw new Error("Sorry, but you have to be logged in to view this page");
   

    async function handleCreate(formData: FormData) {
        setError("");
        setIsSubmitting(true);

        try {
            const res = await fetch("http://localhost:5000/teams/new", {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error);
            }

            await Promise.all([
                queryClient.invalidateQueries({queryKey: ["teams"]}),
                queryClient.invalidateQueries({queryKey: ["team-tags"]}),
            ]);

            router.push("/teams");

        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Failed to create team"
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <TeamForm
            mode="create"
            error={error}
            isSubmitting={isSubmitting}
            onSubmit={handleCreate}
        />
    );
}
