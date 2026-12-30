"use client";
import { ClipLoader } from 'react-spinners';
import { useEffect, useState } from 'react';;
import { Calendar, ExternalLink, FolderGit2, Mail, MessageSquare, Pencil, UserPlus, UserLock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";
import styles from "./ProfileView.module.css";
import Link from 'next/link';
import Image from 'next/image';

type Props = {
    userId?: string;
};
type VisibilityScope = "everyone" | "devconnectMembers" | "teammates" | "hidden";

export default function ProfileView({userId}: Props) {
    const authContext = useAuth();
    const isOwnProfile = !userId || authContext.user?._id === userId; 

    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState('');
    const [user, setUser] = useState<User | null>(!isOwnProfile ? null : authContext.user);
    const [areTeammates, setAreTeammates] = useState(false);

    useEffect(() => {
        async function fetchDeveloper() {
            if (isOwnProfile) return;
    
            setIsFetching(true);
            setError('');
    
            try {
                const res = await fetch(`http://localhost:5000/developers/${userId}`, {
                    headers: {
                        "X-CSRF-Token": authContext.csrfToken
                    },
                    credentials: "include"
                });
    
                const data = await res.json();
    
                if (!res.ok) throw new Error(data.error);
    
                setUser(data.user);
                setAreTeammates(Boolean(data.areTeammates));
    
            } catch (e: any) {
                setError(e.message);
            } finally {
                setIsFetching(false);
            }
        }
    
        fetchDeveloper();
    
    }, [userId, isOwnProfile, authContext.csrfToken]);


    const canView = (scope?: VisibilityScope) => {
        if (isOwnProfile) return true;
        if (!scope || scope === "hidden") return false;
        if (scope === "everyone") return true;
        if (scope === "devconnectMembers") return Boolean(authContext.user);
        if (scope === "teammates") return areTeammates;
    
        return false;
    };

    const isProfileVisible = canView(user?.settings.privacy.profileViewedBy);
    const isEmailVisible = canView(user?.settings.privacy.emailVisibleBy);

    
    if (!isOwnProfile && !isFetching && user && !isProfileVisible) {
        return (
            <div className={styles.stateScreen} role="status">
                <UserLock size={48} color='#4f46e5' />
                <p className={styles.stateText}>Hey, it seems that this developer has turned off profile visibility</p>
                <Link href="/developers" className={styles.secondaryBtn}>
                    Back to Developers
                </Link>
            </div>
        )
    }


    if (isFetching) {
        return (
          <div className={styles.stateScreen} role="status" aria-live="polite">
            <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
            <p className={styles.stateText}>Loading profile...</p>
          </div>
        );
    }
    
    if (error) {
        return (
          <div className={styles.stateScreen} role="alert">
            <p className={styles.errorText}>{error}</p>
            <Link href="/developers" className={styles.secondaryBtn}>
                Back to Developers
            </Link>
          </div>
        );
    }
    
    if (!user) {
        return (
          <div className={styles.stateScreen}>
            <p className={styles.stateText}>Profile not found.</p>
            <Link href="/developers" className={styles.secondaryBtn}>
                Back to Developers
            </Link>
          </div>
        );
    }
    
    const avatarSrc = user.profile.avatar ? `http://localhost:5000/${user.profile.avatar}` : "/avatars/default-avatar.jpg";
    
    const memberSince = new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
    }).format(new Date(user.createdAt));
    
    return (
        <div className={styles.page}>
            <section className={styles.headerCard}>
                <div className={styles.identity}>
                    <div className={styles.avatarWrap}>
                        <Image
                            src={avatarSrc}
                            alt={`${user.username}'s avatar`}
                            width={104}
                            height={104}
                            className={styles.avatar}
                            unoptimized
                        />
                    </div>
                    <div className={styles.meta}>
                        <h1 className={styles.username}>{user.username}</h1>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>
                                <Calendar size={15} />
                                Member since {memberSince}
                            </span>
                            {isEmailVisible && (
                                <span className={styles.metaItem}>
                                    <Mail size={15} />
                                    {user.email}
                                </span>
                            )}
                        </div>
                        {(user.profile.github || user.profile.linkedin) && (
                            <div className={styles.socials}>
                                {user.profile.github && (
                                    <a
                                        href={user.profile.github}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.socialLink}
                                    >
                                        <span>GitHub</span>
                                        <ExternalLink size={12} />
                                    </a>
                                )}
                                {user.profile.linkedin && (
                                    <a
                                        href={user.profile.linkedin}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.socialLink}
                                    >
                                        <span>LinkedIn</span>
                                        <ExternalLink size={12} />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                <div className={styles.actions}>
                    {isOwnProfile ? (
                        <Link href="/settings" className={styles.primaryBtn}>
                            <Pencil size={16} />
                            Edit profile
                        </Link>
                    ) : (
                        <>
                        <Link
                            href={`/messages?to=${user._id}`}
                            className={styles.primaryBtn}
                        >
                            <MessageSquare size={16} />
                            Message
                        </Link>
                        <button type="button" className={styles.secondaryBtn}>
                            <UserPlus size={16} />
                            Invite
                        </button>
                        </>
                    )}
                </div>
            </section>
            <div className={styles.grid}>
                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>About</h2>
                    {user.profile.bio?.trim() ? (
                        <p className={styles.bio}>{user.profile.bio}</p>
                    ) : (
                        <p className={styles.empty}>
                            {isOwnProfile ? (
                                <>
                                No bio added yet.
                                <Link href="/settings" className={styles.inlineLink}>
                                    Add one
                                </Link>
                                .
                                </>
                            ) : (
                                "This developer hasn't added a bio yet."
                            )}
                        </p>
                    )}
                </section>
                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Skills</h2>
                    {user.skills.length > 0 ? (
                        <ul className={styles.skillsList}>
                            {user.skills.map((skill) => (
                                <li key={skill} className={styles.skillBadge}>
                                    {skill}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className={styles.empty}>
                            {isOwnProfile ? (
                                <>
                                No skills listed yet.
                                <Link href="/settings" className={styles.inlineLink}>
                                    Add your stack
                                </Link>
                                </>
                            ) : (
                                "No skills listed yet."
                            )}
                        </p>
                    )}
                </section>
            </div>
            <section className={styles.card}>
                <div className={styles.sectionHeader}>
                    <h2 className={styles.cardTitle}>Projects &amp; Teams</h2>
                    {isOwnProfile && (
                        <Link href="/projects/new" className={styles.inlineLink}>
                            + New project
                        </Link>
                    )}
                </div>
                <div className={styles.placeholderBox}>
                    <FolderGit2 size={28} className={styles.placeholderIcon} />
                    <p className={styles.empty}>
                        {isOwnProfile
                            ? "Projects you create or join will appear here."
                            : "No public projects yet."
                        }
                    </p>
                </div>
            </section>
        </div>
    );
}