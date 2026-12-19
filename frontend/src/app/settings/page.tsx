"use client";
import ProfileSettings from "@/components/ProfileSettings/ProfileSettings";
import { useAuth } from "@/context/AuthContext";
import { SettingOption } from "@/types";
import Image from "next/image";
import { ComponentType, useState } from "react";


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
    //TODO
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
        <div>
            <aside>
                <header>
                    <div>
                        <Image src={`http://localhost:5000/${user!.profile.avatar}` || "/avatars/default-avatar.jpg"} unoptimized width={48} height={48} alt={user!.username} />
                    </div>
                    <div>
                        <span>{user!.username}</span>
                        <p>Your personal account</p>
                    </div>
                </header>
                <ul>
                    {options.map(opt => (
                        <li key={opt.name}>
                            <button onClick={() => handleContentChange(opt.name)} type="button">{opt.name}</button>
                        </li>
                    ))}
                </ul>
            </aside>
            <section>
                <Content />
            </section>
        </div>
    )
}
