"use client";
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';
import styles from "./ProfileSettings.module.css";

export default function ProfileSettings() {
    const {reHydrateUser, user, csrfToken} = useAuth();
    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const twoMb = Math.pow(2, 21);
    
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);
  
    function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        setError("");
    
        if (!file) {
            setPreview(null);
            return;
        }
        if (file.size > twoMb) {
            setError('Avatar must be smaller than 2 MB');
            e.target.value = '';
            setPreview(null);
            return;
        }
        setPreview(URL.createObjectURL(file));
    }
  
    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setSuccess("");
        setIsSubmitting(true);
  
        try {
            const form = e.currentTarget;
            const formData = new FormData(form);

            const avatar = formData.get("avatar");
            if (avatar instanceof File && avatar.size === 0) formData.delete('avatar');
    
            const skills = String(formData.get("skills") ?? "")
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
            formData.set("skills", JSON.stringify(skills));
    
            const res = await fetch('http://localhost:5000/profile', {
                method: 'PATCH',
                credentials: 'include',
                headers: {
                    "X-CSRF-Token": csrfToken
                },
                body: formData,
            });
    
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Something went wrong');
    
            await reHydrateUser();
            setPreview(null);
            setSuccess(data.message || 'Profile updated');
            form.reset();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    }
  
    const avatarSrc = preview ?? (user!.profile.avatar ? `http://localhost:5000/${user!.profile.avatar}` : "/avatars/default-avatar.jpg");
    
    return (
        <div className={styles.root}>
            {error && <p className={styles.error}>{error}</p>}
            {success && <p className={styles.success}>{success}</p>}
    
            <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.avatarField}>
                    <Image className={styles.preview} src={avatarSrc} unoptimized alt="Your avatar" width={96} height={96} />
                    <label htmlFor="avatar">Your avatar:</label>
                    <input
                        id="avatar"
                        name="avatar"
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        onChange={handleAvatarChange}
                    />
                </div>
                <div>
                    <label htmlFor="username">Your username:</label>
                    <input id="username" name="username" type="text" required defaultValue={user!.username} />
                </div>
                <div>
                    <label htmlFor="email">Your email:</label>
                    <input id="email" name="email" type="email" required defaultValue={user!.email} />
                </div>
                <div>
                    <label htmlFor="bio">Bio:</label>
                    <textarea id="bio" name="bio" rows={4} cols={25} defaultValue={user!.profile.bio} />
                </div>
                <div>
                    <label htmlFor="github">GitHub:</label>
                    <input id="github" name="github" type="url" defaultValue={user!.profile.github} />
                </div>
                <div>
                    <label htmlFor="linkedin">LinkedIn:</label>
                    <input id="linkedin" name="linkedin" type="url" defaultValue={user!.profile.linkedin} />
                </div>
                <div>
                    <label htmlFor="skills">Skills (comma separated):</label>
                    <input id="skills" name="skills" type="text" defaultValue={user!.skills.join(', ')} />
                </div>
        
                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : 'Save changes'}
                </button>
            </form>
        </div>
    );
}