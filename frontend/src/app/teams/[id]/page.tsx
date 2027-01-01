"use client";
import { useAuth } from "@/context/AuthContext";
import { Team } from "@/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { ClipLoader } from "react-spinners";
import { Users, CalendarDays, Lock, Globe, Pencil, Trash2, UserRound } from "lucide-react";
import Image from "next/image";
import { getInitials, formatDate } from "@/utils";
import Link from "next/link";
import styles from "./page.module.css";
import Modal from "@/components/Modal/Modal";
import { useState } from "react";

export default function TeamPage() {
    const {id} = useParams();
    const {csrfToken, user} = useAuth();
    const [isOpen, setIsOpen] = useState(false);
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

    const deleteTeamMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch(`http://localhost:5000/teams/${encodeURIComponent(id!.toString())}`, {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });
    
            const data = await res.json();
    
            if (!res.ok) throw new Error(data.error);
    
            return data;
        },
        onSuccess: async () => {
            queryClient.removeQueries({queryKey: ["team", id]});

            await Promise.all([
                queryClient.invalidateQueries({queryKey: ["teams"]}),
                queryClient.invalidateQueries({queryKey: ["team-tags"]}),
            ]);
    
            router.push("/teams");
        },
    });

    const joinTeamMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch(`http://localhost:5000/teams/${encodeURIComponent(id!.toString())}/join`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });
    
            const data = await res.json();
    
            if (!res.ok) throw new Error(data.error);
            
            alert(data.message);
            return data;
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({queryKey: ["teams"]}),
                queryClient.invalidateQueries({queryKey: ["team", id]}),
            ]);
        },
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

    function handleDelete() {
        deleteTeamMutation.mutate();
    }

    const team = query.data.team as Team;
    const isOwner = user._id === team.ownerId;
    const isAdmin = team.members.some(member => member.userId === user._id && member.role === "admin");
    const memberCount = team.members.length;
    const isJoined = Boolean(team.members.some(member => member.userId === user._id));
    const isFull = team.maxMembers !== null && memberCount >= team.maxMembers;


    return (
        <>
        <Modal
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            title={`Delete ${team.name}?`}
        >
            <div className={styles.modalContent}>
                <p className={styles.modalText}>
                    Are you sure you want to delete <strong>{team.name}</strong>?
                </p>
                <p className={styles.modalText}>
                    This will permanently delete the team and remove its page
                    from DevConnect. This action cannot be undone.
                </p>
                {deleteTeamMutation.isError && <p className={styles.modalError} role="alert">{deleteTeamMutation.error.message}</p>}
                <div className={styles.modalActions}>
                    <button
                        className={styles.secondaryButton}
                        type="button"
                        onClick={() => setIsOpen(false)}
                        disabled={deleteTeamMutation.isPending}
                    >
                        Cancel
                    </button>
                    <button
                        className={styles.dangerSolid}
                        type="button"
                        onClick={handleDelete}
                        disabled={deleteTeamMutation.isPending}
                    >
                        {deleteTeamMutation.isPending
                            ? "Deleting..."
                            : "Delete team"}
                    </button>
                </div>
            </div>
        </Modal>
        <article className={styles.root}>
            <header className={styles.header}>
                <div className={styles.identity}>
                    <div className={styles.avatar}>
                        {team.avatar ? (
                            <Image unoptimized fill sizes="88px" src={`http://localhost:5000/${team.avatar}`} alt={`${team.name} avatar`} className={styles.avatarImage} />
                        ) : (
                            <span>{getInitials(team.name)}</span>
                        )}
                    </div>
                    <div>
                        <h1>{team.name}</h1>
                        <p>
                            {team.description || "No description provided."}
                        </p>
                    </div>
                </div>
                <div className={styles.actions}>
                    {isJoined ? (
                        <>
                            {(isOwner || isAdmin) && (
                                <Link href={`/teams/${team._id}/edit`}>
                                    <Pencil size={16} />
                                    Edit team
                                </Link>
                            )}

                            {isOwner && (
                                <button
                                    className={styles.deleteButton}
                                    onClick={() => setIsOpen(true)}
                                    type="button"
                                    aria-label="Delete team"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </>
                    ) : (
                        !isFull && (
                            <button disabled={joinTeamMutation.isPending} onClick={() => joinTeamMutation.mutate()} className={styles.joinButton} type="button">
                                {team.joinPolicy === "open" ? "Join team" : "Request to join"}
                            </button>
                        )
                    )}
                </div>
            </header>
            <div className={styles.tags}>
                {team.tags.map(tag => (
                    <span key={tag}>
                        {tag}
                    </span>
                ))}
            </div>
            <section className={styles.stats}>
                <div>
                    <Users size={18} />
                    <div>
                        <span>Members</span>
                        <strong>
                            {memberCount}{team.maxMembers !== null && ` / ${team.maxMembers}`}
                        </strong>
                    </div>
                </div>
                <div>
                    {team.isPrivate ? (
                        <Lock size={18} />
                    ) : (
                        <Globe size={18} />
                    )}
                    <div>
                        <span>Visibility</span>
                        <strong>
                            {team.isPrivate ? "Private" : "Public"}
                        </strong>
                    </div>
                </div>
                <div>
                    <UserRound size={18} />
                    <div>
                        <span>Join policy</span>
                        <strong>
                            {team.joinPolicy === "invite-only"
                                ? "Invite only"
                                : team.joinPolicy === "approval"
                                    ? "Approval required"
                                    : "Open"}
                        </strong>
                    </div>
                </div>
                <div>
                    <CalendarDays size={18} />
                    <div>
                        <span>Created</span>
                        <strong>{formatDate(team.createdAt)}</strong>
                    </div>
                </div>
            </section>
            <section className={styles.recruitment}>
                <div>
                    <h2>Recruitment</h2>
                    <p>
                        {team.isRecruiting
                            ? "This team is currently looking for new members."
                            : "This team is not currently recruiting."}
                    </p>
                </div>
                <span className={`${styles.badge} ${team.isRecruiting ? styles.badgeOn : ""}`}>
                    {team.isRecruiting ? "Recruiting" : "Not recruiting"}
                </span>
            </section>
            {team.openRoles && team.openRoles.length > 0 && (
                <section className={styles.card}>
                    <h2>Open positions</h2>
                    <div>
                        {team.openRoles.map(role => <span key={role}>{role}</span>)}
                    </div>
                </section>
            )}
            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <h2>Team members</h2>
                    <span>{memberCount} members</span>
                </div>
                <div className={styles.memberGrid}>
                    {team.members.map(member => {
                        const username = member.user?.username ?? "Unknown user";
                        const avatarSrc = member.user?.avatar ? `http://localhost:5000/${member?.user?.avatar}` : "/avatars/default-avatar.jpg";
                        return (
                            <article key={member.userId} className={styles.memberCard}>
                                <div className={styles.memberTop}>
                                    <div className={styles.memberAvatar}>
                                        <Image unoptimized fill sizes="44px" src={avatarSrc} alt={`${username}'s avatar`} />
                                    </div>
                                    <div className={styles.memberInfo}>
                                        <strong>{username}</strong>
                                        <span className={styles.role}>{member.role}</span>
                                    </div>
                                </div>
                                <div className={styles.skills}>
                                    {member.user?.skills && member.user?.skills.length > 0 ? (
                                        <>
                                            {member.user?.skills?.slice(0, 3).map(skill => <span key={skill}>{skill}</span>)}
                                            {(member.user?.skills?.length ?? 0) > 3 && (
                                                <span>
                                                    +{member.user!.skills!.length - 3}
                                                </span>
                                            )}
                                        </>
                                    ) : (
                                        <p style={{fontSize: "14px", color: "color-mix(in srgb, CanvasText 65%, transparent)"}}>No skills added yet...</p>
                                    )}
                                </div>
                                <span className={styles.joined}>
                                    Joined {formatDate(member.joinedAt)}
                                </span>
                            </article>
                        );
                    })}
                </div>
            </section>
        </article>
        </>
    );
}