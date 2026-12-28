import Link from "next/link";
import Image from "next/image";
import { Team, TeamsTab, TeamRole } from "@/types";
import { ArrowUpRight, Users } from "lucide-react";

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
        <Link
            href={`/teams/${team._id}`}
            aria-label={`Open ${team.name}`}
        >
            <div>
                <div>
                    <div>
                        {team.avatar ? (
                            <Image unoptimized src={team.avatar} alt="" />
                        ) : (
                            <span>
                                {getInitials(team.name)}
                            </span>
                        )}
                    </div>
                    <div>
                        <h3>{team.name}</h3>

                        <span>
                            <Users size={14} />
                            {memberCountLabel}
                        </span>
                    </div>
                </div>
                {activeTab === "mine" ? (
                    <span>{roleLabels[role]}</span>
                ) : isJoined ? (
                    <span>Joined</span>
                ) : null}
            </div>
            <p>
                {team.description || "No description provided."}
            </p>
            <div>
                {team.tags.slice(0, 3).map(tag => (
                    <span key={tag}>
                        {tag}
                    </span>
                ))}
                {team.tags.length > 3 && (
                    <span>
                        +{team.tags.length - 3}
                    </span>
                )}
            </div>

            <div>
                {team.isRecruiting ? (
                    <span>
                        Recruiting
                    </span>
                ) : (
                    <span>
                        {team.isPrivate ? "Private" : "Public"}
                    </span>
                )}
                <span>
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