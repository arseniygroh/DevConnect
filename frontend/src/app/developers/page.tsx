"use client";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { ClipLoader } from 'react-spinners';
import { ArrowUpRight, Code2 } from "lucide-react";
import styles from "./page.module.css";
import { User } from "@/types";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import Pagination from "@/components/Pagination/Pagination";


export default function DevelopersPage() {
    const {csrfToken} = useAuth();
    const [page, setPage] = useState(1);
    const query = useQuery({
        queryKey: ['developers', page], 
        queryFn: async () => {
            const res = await fetch(`http://localhost:5000/developers?page=${page}`, {
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken
                }
            });
            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);
            return resData;
        },
        staleTime: 1000 * 60 * 5
    });

    const handleNext = useCallback(() => setPage(prev => prev + 1), []);
    const handlePrev = useCallback(() => setPage(prev => prev - 1), []);

    if (query.isLoading) {
        return (
            <div className={styles.status} role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Fetching developers...</p>
            </div>
        );
    }

    if (query.isError) {
        return (
            <div className={styles.status}>
                <h3>Error Occurred</h3>
                <p>{query.error.message}</p>
            </div>
        );
    }

    const developers = query.data.developers;

    if (!developers || developers.length === 0) {
        return (
            <div className={styles.status}>
                <Code2 size={40} />
                <h3>No developers found</h3>
                <p>There are no developers to display yet.</p>
            </div>
        );
    }

    return (
        <section className={styles.container}>
            <header className={styles.heading}>
                <div>
                    <h1>Discover Developers</h1>
                    <p>Find developers and connect with them.</p>
                </div>
                <span className={styles.count}>
                    {query.data.totalDevelopers} developers
                </span>
            </header>
            <div className={styles.grid}>
                {developers.map((developer: Omit<User, "settings" | "email">) => {
                    const avatarSrc = developer.profile.avatar ? `http://localhost:5000/${developer.profile.avatar}` : "/avatars/default-avatar.jpg";
                    return (
                        <Link
                            key={developer._id}
                            className={styles.card}
                            href={`/developers/${developer._id}`}
                        >
                            <div className={styles.cardTop}>
                                <div className={styles.avatar}>
                                    <Image
                                        src={avatarSrc}
                                        alt={`${developer.username}'s avatar`}
                                        fill
                                        unoptimized
                                        sizes="56px"
                                        className={styles.avatarImage}
                                    />
                                </div>
                                <ArrowUpRight size={19} className={styles.arrow}/>
                            </div>
                            <div className={styles.identity}>
                                <h3>{developer.username}</h3>
                                <span>@{developer.username}</span>
                            </div>
                            <div className={styles.skills}>
                                {developer.skills?.length > 0 ? (
                                    <>
                                        {developer.skills.slice(0, 3).map((skill, index) => (
                                            <span key={`${skill}-${index}`}>
                                                {skill}
                                            </span>
                                        ))}
        
                                        {developer.skills.length > 3 && (
                                            <span className={styles.more}>
                                                +{developer.skills.length - 3}
                                            </span>
                                        )}
                                    </>
                                ) : (
                                    <span className={styles.noSkills}>
                                        No skills added
                                    </span>
                                )}
                            </div>
                            <div className={styles.cardFooter}>
                                <span>View profile</span>
                                <ArrowUpRight size={16} />
                            </div>
                        </Link>
                    )
                })}
            </div>
            <Pagination 
                page={page} 
                totalPages={query.data.totalPages}  
                hasNext={query.data.hasNext}
                hasPrevious={query.data.hasPrevious}
                handleNext={handleNext}
                handlePrev={handlePrev}
            />
        </section>
    );
}