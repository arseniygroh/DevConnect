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