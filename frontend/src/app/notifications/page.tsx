"use client";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import { Notification } from "@/types";
import { ClipLoader } from "react-spinners";
import Link from "next/link";
import { formatDate } from "@/utils";
import Pagination from "@/components/Pagination/Pagination";
import styles from "./page.module.css";

const limit = 20;

type NotificationGroup = "all" | "unread" | "teams" | "invites" | "projects";

const filterTabs: {key: NotificationGroup; label: string}[] = [
    {key: "all", label: "All"},
    {key: "unread", label: "Unread"},
    {key: "teams", label: "Teams"},
    {key: "invites", label: "Invites"},
    {key: "projects", label: "Projects"},
];

type ResponseData = {
    notifications: Notification[];
    unreadCount: number;
    page: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
};

export default function NotificationsPage() {
    const {user, csrfToken} = useAuth();
    const [page, setPage] = useState(1);
    const [filter, setFilter] = useState<NotificationGroup>("all");
    const [actionError, setActionError] = useState<string | null>(null);
    const queryClient = useQueryClient();

    if (!user) throw new Error("Sorry, but you have to be logged in to view this page");

    const query = useQuery({
        queryKey: ["notifications", page, filter],
        enabled: Boolean(user),
        queryFn: async () => {
            const res = await fetch(`http://localhost:5000/notifications?page=${page}&limit=${limit}&filter=${filter}`, {
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);

            return resData as ResponseData;
        },
        staleTime: 1000 * 60,
    });

    const markReadMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await fetch(`http://localhost:5000/notifications/mark-as-read/${encodeURIComponent(id)}`, {
                method: "PATCH",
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
            setActionError(null);
            await queryClient.invalidateQueries({queryKey: ["notifications"]});
        },
        onError: (err: Error) => setActionError(err.message),
    });

    const markAllReadMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch("http://localhost:5000/notifications/mark-all-as-read", {
                method: "PATCH",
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
            setActionError(null);
            await queryClient.invalidateQueries({queryKey: ["notifications"]});
        },
        onError: (err: Error) => setActionError(err.message),
    });

    const deleteNotificationMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await fetch(`http://localhost:5000/notifications/${encodeURIComponent(id)}`, {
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
            setActionError(null);
            await queryClient.invalidateQueries({queryKey: ["notifications"]});
        },
        onError: (err: Error) => setActionError(err.message),
    });

    const respondRequestMutation = useMutation({
        mutationFn: async ({requestId, action, notificationId}: {
            requestId: string;
            action: "accept" | "reject";
            notificationId: string;
        }) => {
            const res = await fetch(`http://localhost:5000/team-requests/${encodeURIComponent(requestId)}/${action}`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            return {data, notificationId};
        },
        onSuccess: async ({notificationId}) => {
            setActionError(null);
            markReadMutation.mutate(notificationId);
            await queryClient.invalidateQueries({queryKey: ["teams"]});
        },
        onError: (err: Error) => setActionError(err.message),
    });

    const handleNext = useCallback(() => setPage((prev) => prev + 1), []);
    const handlePrev = useCallback(() => setPage((prev) => Math.max(1, prev - 1)), []);


    if (query.isLoading) {
        return (
            <div className={styles.status} role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Fetching notifications...</p>
            </div>
        );
    }

    if (query.isError) {
        return (
            <div className={styles.status} role="alert">
                <h3>Error Occurred</h3>
                <p>{query.error.message}</p>
            </div>
        );
    }

    const data = query.data!;
    const {notifications, unreadCount, totalPages, hasNext, hasPrevious} = data;

    const handleFilterChange = (nextFilter: NotificationGroup) => {
        setFilter(nextFilter);
        setPage(1);
    };

    return (
        <section className={styles.root}>
            <header className={styles.header}>
                <h1>Notifications</h1>
                <p>Unread: {unreadCount}</p>
                <button
                    type="button"
                    onClick={() => markAllReadMutation.mutate()}
                    disabled={unreadCount === 0 || markAllReadMutation.isPending}
                >
                    {markAllReadMutation.isPending ? "Marking..." : "Mark all as read"}
                </button>
            </header>
            <nav aria-label="Notification filters" className={styles.filters}>
                {filterTabs.map(tab => (
                    <button
                        key={tab.key}
                        type="button"
                        aria-pressed={filter === tab.key}
                        onClick={() => handleFilterChange(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>
            {actionError && <p role="alert" className={styles.error}>{actionError}</p>}
            {notifications.length === 0 ? (
                <p className={styles.empty}>No notifications found.</p>
            ) : (
                <ul className={styles.list}>
                    {notifications.map((notification) => {
                        const isActionable = 
                            (notification.type === "team_invite" || notification.type === "team_request") 
                            && Boolean(notification.metadata?.requestId);

                        return (
                            <li
                                key={notification._id}
                                data-read={notification.isRead}
                            >
                                <div className={styles.content}>
                                    <h2>{notification.title}</h2>
                                    {!notification.isRead && <span>Unread</span>}
                                    <p>{notification.message}</p>
                                    <time dateTime={notification.createdAt}>
                                        {formatDate(notification.createdAt)}
                                    </time>
                                </div>
                                <div className={styles.actions}>
                                    {notification.metadata?.teamId && (
                                        <Link href={`/teams/${notification.metadata.teamId}`}>
                                            View team
                                        </Link>
                                    )}
                                    {isActionable && notification.metadata?.requestId && (
                                        <>
                                            <button
                                                type="button"
                                                disabled={respondRequestMutation.isPending}
                                                className={styles.accept}
                                                onClick={() =>
                                                    respondRequestMutation.mutate({
                                                        requestId: notification.metadata!.requestId,
                                                        action: "accept",
                                                        notificationId: notification._id,
                                                    })
                                                }
                                            >
                                                Accept
                                            </button>
                                            <button
                                                type="button"
                                                disabled={respondRequestMutation.isPending}
                                                onClick={() =>
                                                    respondRequestMutation.mutate({
                                                        requestId: notification.metadata!.requestId,
                                                        action: "reject",
                                                        notificationId: notification._id,
                                                    })
                                                }
                                            >
                                                Reject
                                            </button>
                                        </>
                                    )}
                                    {!notification.isRead && (
                                        <button
                                            type="button"
                                            disabled={markReadMutation.isPending}
                                            onClick={() => markReadMutation.mutate(notification._id)}
                                        >
                                            Mark as read
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className={styles.delete}
                                        disabled={deleteNotificationMutation.isPending}
                                        onClick={() => deleteNotificationMutation.mutate(notification._id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            <Pagination 
                page={page} 
                handleNext={handleNext} 
                handlePrev={handlePrev} 
                hasNext={hasNext} 
                hasPrevious={hasPrevious} 
                totalPages={totalPages} 
            />
        </section>
    );
}