export interface User {
    _id: string;
    username: string;
    email: string;
    profile: Profile;
    skills: string[];
    settings: Settings;
    createdAt: string;
    updatedAt: string;
}

type Settings = {
    notifications: NotificationsSettings;
    privacy: PrivacySettings;
}

export interface Profile {
    bio: string;
    avatar: string | null;
    github: string;
    linkedin: string;
}

export type SettingOption = {
    name: string;
    isOpen: boolean;
}

export interface DetailedSession {
    _id: string;
    sessionId: string;
    browser?: string;
    browserVersion?: string;
    os?: string;
    osVersion?: string;
    device: string;
    ip?: string;
    createdAt: string;
    lastActiveAt: string;
    isCurrent: boolean;
}

export type NotificationsSettings = {
    messagesAndMentions: boolean;
    projectsAndTeams: boolean;
    tasks: boolean;
    deliveryPreference: "in-app" | "email" | "muted";
    doNotDisturb: boolean;
}

export type PrivacySettings = {
    incognito: boolean;
    profileViewedBy: "everyone" | "devconnectMembers" | "teammates";
    emailVisibleBy: "everyone" | "hidden" | "teammates";
    onlineStatus: boolean;
    messagedBy: "everyone" | "teammates";
    isInvitable: boolean;
}

export type TeamRole = "owner" | "admin" | "member";

export interface TeamMember {
    userId: string;
    role: TeamRole;
    joinedAt: string;
    user?: {
        username: string;
        avatar: string | null;
        skills?: string[];
    };
}

export interface Team {
    _id: string;
    name: string;
    description: string | null;
    tags: string[];
    openRoles?: string[];
    avatar: string | null;
    ownerId: string;
    members: TeamMember[];
    maxMembers: number | null;
    isPrivate: boolean;
    joinPolicy: "open" | "approval" | "invite-only";
    isRecruiting: boolean;
    createdAt: string;
    updatedAt: string;
}

export type TeamsTab = "community" | "mine";

export type NotificationType = "team_join" | 
"team_request" | "team_invite" | "team_invite_accepted" | 
"team_invite_rejected" | "team_request_accepted" | "team_request_rejected" | 
"project_update" | "task_assigned";

export interface Notification {
    _id: string;
    userId: string;
    actorId: string | null;
    type: NotificationType;
    title: string;
    message: string;
    metadata: {
        teamId: string;
        requestId: string;
    } | null;
    isRead: boolean;
    createdAt: string;
}