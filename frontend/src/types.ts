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