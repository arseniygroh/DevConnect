"use client";
import ProfileSettings from "@/components/ProfileSettings/ProfileSettings";
import { useAuth } from "@/context/AuthContext";
import { SettingOption } from "@/types";
import Image from "next/image";
import { ComponentType, useState } from "react";
import styles from "./page.module.css";
import SecurityPage from "@/components/SecurityPage/SecurityPage";
import NotificationsSettingsTab from "@/components/NotificationsSettingsTab/NotificationsSettingsTab";
import PrivacyTab from "@/components/PrivacyTab/PrivacyTab";
import DangerZoneTab from "@/components/DangerZoneTab/DangerZoneTab";


const settingsOptions: SettingOption[] = [
    {
        name: "Profile",
        isOpen: true 
    }, 
    {
        name: "Security & Sessions",
        isOpen: false
    }, 
    {
        name: "Notifications",
        isOpen: false
    },
    {
        name: "Privacy & Visibility",
        isOpen: false
    }, 
    {
        name: "Danger Zone",
        isOpen: false
    }
];

const content: Record<string, ComponentType> = {
    "Profile": ProfileSettings,
    "Security & Sessions": SecurityPage,
    "Notifications": NotificationsSettingsTab,
    "Privacy & Visibility": PrivacyTab,
    "Danger Zone": DangerZoneTab
};

export default function SettingsPage() {
    const [options, setOptions] = useState<SettingOption[]>(settingsOptions);
    const [visible, setVisible] = useState('Profile');
    const {user, loading} = useAuth();

    if (!loading && !user) {
        throw new Error("You have to log in first to visit this page");
    }

    function handleContentChange(name: string) {
        const newOptions = options.map(opt => {
            if (opt.name === name) {
                return {...opt, isOpen: true}
            }
            return {...opt, isOpen: false}
        });
        
        setVisible(name);
        setOptions(newOptions);
    }
    const Content = content[visible];
    return (
        <div className={styles.layout}>
            <aside className={styles.sidebar}>
                <header className={styles.profile}>
                    <div>
                        <Image 
                            src={user!.profile.avatar ? `http://localhost:5000/${user!.profile.avatar}` : "/avatars/default-avatar.jpg"} 
                            unoptimized 
                            width={48}
                            height={48} 
                            alt={user!.username} 
                            className={styles.avatar}
                        /> 
                    </div>
                    <div>
                        <span>{user!.username}</span>
                        <p>Your personal account</p>
                    </div>
                </header>
                <ul className={styles.tabs}>
                    {options.map(opt => (
                        <li key={opt.name}>
                            <button
                                type="button"
                                onClick={() => handleContentChange(opt.name)}
                                className={[
                                    styles.tab,
                                    opt.isOpen && styles.active,
                                    opt.name === "Danger Zone" && styles.danger,
                                ].filter(Boolean).join(" ")}
                            >
                                {opt.name}
                            </button>
                        </li>
                    ))}
                </ul>
            </aside>
            <section className={styles.content}>
                <Content />
            </section>
        </div>
    )
}
