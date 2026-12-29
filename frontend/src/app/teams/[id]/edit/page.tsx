"use client";
import { useAuth } from "@/context/AuthContext";
import { Team } from "@/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ClipLoader } from "react-spinners";
import TeamForm from "@/components/TeamForm/TeamForm";
import styles from "./page.module.css";

export default function EditTeamPage() {
    const {id} = useParams();
    const {csrfToken, user} = useAuth();
    const [error, setError] = useState("");
    const [isSubmitting ,setIsSubmitting] = useState(false);
    const queryClient = useQueryClient();
    const router = useRouter();

    if (!user) throw new Error("Sorry, but you have to be logged in to view this page");

    const query = useQuery({
        queryKey: ["team", id],
        queryFn: async () => {
            const res = await fetch(`http://localhost:5000/teams/${encodeURIComponent(id!.toString())}`, {
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });

            const resData = await res.json();

            if (!res.ok) throw new Error(resData.error);

            return resData;
        },
        staleTime: 1000 * 60 * 5,
    });

    if (query.isLoading) {
        return (
            <div className={styles.status} role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Fetching team...</p>
            </div>
        )
    }
   
    if (query.isError) {
        return (
            <div className={styles.status}>
                <h3>Error Occurred</h3>
                <p>{query.error.message}</p>
            </div>
        )
    }

    const team: Team = query.data.team;

    async function handleEdit(formData: FormData) {
        setError("");
        setIsSubmitting(true);
    
        try {
            const res = await fetch(`http://localhost:5000/teams/${encodeURIComponent(id!.toString())}`, {
                method: "PATCH",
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
                queryClient.invalidateQueries({queryKey: ["team", id]}),
                queryClient.invalidateQueries({queryKey: ["teams"]}),
                queryClient.invalidateQueries({queryKey: ["team-tags"]}),
            ]);
    
            router.push(`/teams/${id}`);
    
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    const avatarUrl = team.avatar ? `http://localhost:5000/${team.avatar}` : null;

    return (
        <TeamForm
            key={team._id}
            mode="edit"
            initialTeam={team}
            initialAvatarUrl={avatarUrl}
            error={error}
            isSubmitting={isSubmitting}
            cancelHref={`/teams/${team._id}`}
            onSubmit={handleEdit}
        />
    );
}