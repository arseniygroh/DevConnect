export interface User {
    _id: string;
    username: string;
    email: string;
    profile: Profile;
    skills: string[];
    createdAt: string;
    updatedAt: string;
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
    browser: {
        name: string;
        version: string;
    };
    os: {
        name: string;
        version: string;
    };
    device: {
        vendor?: string;
        model?: string;
        type: 'desktop' | 'mobile' | 'tablet' | 'wearable' | 'console' | 'smarttv' | 'embedded' | 'unknown';
    };
    ip: string;
    createdAt: string;
    lastActiveAt: string;
    isCurrent: boolean;
}