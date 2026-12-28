import Link from "next/link";
import Image from "next/image";
import { Team, TeamsTab, TeamRole } from "@/types";
import { ArrowUpRight, Users } from "lucide-react";
import styles from "./TeamCard.module.css";

type Props = {
    team: Team;
    currentUserId: string;
    activeTab: TeamsTab;
}

export default function TeamCard({team, currentUserId, activeTab}: Props) {
    const membership = team.members.find(member => member.userId === currentUserId);

    const isOwner = team.ownerId === currentUserId;
    const isJoined = isOwner || !!membership;

    const role: TeamRole = isOwner ? "owner" : membership?.role ?? "member";

    const roleLabels: Record<TeamRole, string> = {
        owner: "Owner",
        admin: "Admin",
        member: "Member",
    };

    const memberCount = team.members.length;

    const memberCountLabel =
        team.maxMembers !== null
        ? `${memberCount} / ${team.maxMembers} members`
        : `${memberCount} ${memberCount === 1 ? "member" : "members"}`;

    const actionLabel = 
        activeTab === "mine" ? "Open team" : isJoined
        ? "Open team" : team.joinPolicy === "approval"
        ? "Request to join" : "View team";

    return (
        <Link href={`/teams/${team._id}`} aria-label={`Open ${team.name}`} className={styles.card}>
            <div className={styles.top}>
                <div className={styles.identity}>
                    <div className={styles.avatar}>
                        {team.avatar ? (
                            <Image unoptimized fill sizes="48px" src={team.avatar} alt="" className={styles.avatarImage} />
                        ) : (
                            <span>{getInitials(team.name)}</span>
                        )}
                    </div>
                    <div className={styles.info}>
                        <h3>{team.name}</h3>
                        <span className={styles.members}>
                            <Users size={14} />
                            {memberCountLabel}
                        </span>
                    </div>
                </div>
                {activeTab === "mine" ? (
                    <span className={styles.badge}>{roleLabels[role]}</span>
                ) : isJoined ? (
                    <span className={styles.badge}>Joined</span>
                ) : null}
            </div>
            <p className={styles.description}>
                {team.description || "No description provided."}
            </p>
            <div className={styles.tags}>
                {team.tags.slice(0, 3).map(tag => (
                    <span key={tag} className={styles.tag}>{tag}</span>
                ))}
                {team.tags.length > 3 && (
                    <span className={styles.more}>+{team.tags.length - 3}</span>
                )}
            </div>
            <div className={styles.footer}>
                {team.isRecruiting ? (
                    <span className={styles.recruiting}>Recruiting</span>
                ) : (
                    <span className={styles.visibility}>{team.isPrivate ? "Private" : "Public"}</span>
                )}
                <span className={styles.action}>
                    {actionLabel}
                    <ArrowUpRight size={16} />
                </span>
            </div>
        </Link>
    );
}

function getInitials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();
}