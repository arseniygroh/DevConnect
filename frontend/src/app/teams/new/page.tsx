"use client";

import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChangeEvent, KeyboardEvent, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import styles from "./page.module.css";

type JoinPolicy = "open" | "approval" | "invite-only";

export default function CreateTeamPage() {
    const {user, loading, csrfToken} = useAuth();
    const router = useRouter();
    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState("");
    const [openRoles, setOpenRoles] = useState<string[]>([]);
    const [roleInput, setRoleInput] = useState("");
    const [isPrivate, setIsPrivate] = useState(false);
    const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>("approval");

    const queryClient = useQueryClient();

    const twoMb = 2 * 1024 * 1024;

    useEffect(() => {
        if (!loading && !user) {
            router.replace("/login");
        }
    }, [loading, user, router]);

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
            setError("Avatar must be smaller than 2 MB");
            e.target.value = "";
            setPreview(null);
            return;
        }
        setPreview(URL.createObjectURL(file));
    }

    function addTag() {
        const cleaned = tagInput.trim();
        if (!cleaned || tags.length >= 8) return;
        if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
            setTags((prev) => [...prev, cleaned]);
        }
        setTagInput("");
    }

    function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addTag();
        }
    }

    function addRole() {
        const cleaned = roleInput.trim();
        if (!cleaned) return;
        if (!openRoles.some((r) => r.toLowerCase() === cleaned.toLowerCase())) {
            setOpenRoles((prev) => [...prev, cleaned]);
        }
        setRoleInput("");
    }

    function handleRoleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addRole();
        }
    }

    function handleVisibilityChange(nextIsPrivate: boolean) {
        setIsPrivate(nextIsPrivate);
        if (nextIsPrivate) {
            setJoinPolicy("invite-only");
        }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);
        const form = e.currentTarget;
        try {
            const formData = new FormData(form);
            formData.delete("visibility");
            formData.set("tags", JSON.stringify(tags));
            formData.set("openRoles", JSON.stringify(openRoles));
            formData.append("isPrivate", String(isPrivate));
            formData.set("joinPolicy", joinPolicy);

            const res = await fetch("http://localhost:5000/teams/new", {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken
                }, 
                body: formData
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error);
            form.reset();

            await Promise.all([
                queryClient.invalidateQueries({queryKey: ["teams"]}),
                queryClient.invalidateQueries({queryKey: ["team-tags"]}),
            ]);

            router.push("/teams");

        } catch(e: any) {
            setError(e.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <section className={styles.root}>
            <header>
                <Link href="/teams" className={styles.back}>Back to Teams</Link>
                <h2>Create a new Team</h2>
                <p>Set up your workspace, define what you're building, and invite collaborators.</p>
            </header>

            {error && <p role="alert" className={styles.error}>{error}</p>}
            <form action="" className={styles.form} onSubmit={handleSubmit} method="POST">
                <fieldset>
                    <legend>Basic Info</legend>
                    <div className={styles.avatarField}>
                        {preview ? (
                            <Image src={preview} className={styles.preview} unoptimized alt="Team avatar preview" width={96} height={96} />
                        ) : (
                            <div className={styles.previewEmpty}>No image selected</div>
                        )}
                        <label htmlFor="avatar">Team Avatar</label>
                        <input
                            id="avatar"
                            name="avatar"
                            type="file"
                            accept=".jpg,.jpeg,.png"
                            onChange={handleAvatarChange}
                        />
                        {preview && (
                            <button type="button" onClick={() => setPreview(null)}>
                                Remove
                            </button>
                        )}
                    </div>
                    <div>
                        <label htmlFor="name">Name</label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            minLength={3}
                            maxLength={64}
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            rows={5}
                            cols={25}
                            maxLength={500}
                        />
                    </div>
                </fieldset>
                <fieldset>
                    <legend>Discovery & Matching</legend>
                    <div>
                        <label htmlFor="tags-input">Tags (up to 8)</label>
                        <div className={styles.inlineAdd}>
                            <input
                                type="text"
                                id="tags-input"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleTagKeyDown}
                                placeholder="Type a tag and press Enter (e.g. React)"
                            />
                            <button type="button" onClick={addTag} disabled={tags.length >= 8}>
                                Add
                            </button>
                        </div>
                        {tags.length > 0 && (
                            <ul className={styles.chips}>
                                {tags.map((tag) => (
                                    <li key={tag}>
                                        <span>{tag}</span>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${tag}`}
                                            onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                                        >
                                            x
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div>
                        <label htmlFor="roles-input">Open Roles</label>
                        <div className={styles.inlineAdd}>
                            <input
                                type="text"
                                id="roles-input"
                                value={roleInput}
                                onChange={(e) => setRoleInput(e.target.value)}
                                onKeyDown={handleRoleKeyDown}
                                placeholder="Backend, UI/UX, DevOps"
                            />
                            <button type="button" onClick={addRole}>
                                Add
                            </button>
                        </div>
                        {openRoles.length > 0 && (
                            <ul className={styles.chips}>
                                {openRoles.map((role) => (
                                    <li key={role}>
                                        <span>{role}</span>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${role}`}
                                            onClick={() => setOpenRoles((prev) => prev.filter((r) => r !== role))}
                                        >
                                            x
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className={styles.choice}>
                        <input
                            type="checkbox"
                            id="isRecruiting"
                            name="isRecruiting"
                            defaultChecked
                        />
                        <label htmlFor="isRecruiting">Actively looking for teammates</label>
                    </div>
                </fieldset>
                <fieldset>
                    <legend>Privacy & Membership</legend>
                    <div className={styles.radioGroup}>
                        <div className={styles.choice}>
                            <input
                                type="radio"
                                id="visibility-public"
                                name="visibility"
                                value="public"
                                checked={!isPrivate}
                                onChange={() => handleVisibilityChange(false)}
                            />
                            <label htmlFor="visibility-public">
                                Public — Visible in the Explore tab; anyone can find it.
                            </label>
                        </div>
                        <div className={styles.choice}>
                            <input
                                type="radio"
                                id="visibility-private"
                                name="visibility"
                                value="private"
                                checked={isPrivate}
                                onChange={() => handleVisibilityChange(true)}
                            />
                            <label htmlFor="visibility-private">
                                Private — Hidden from Explore; only visible to members.
                            </label>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="joinPolicy">Join Policy</label>
                        <select
                            id="joinPolicy"
                            name="joinPolicy"
                            value={joinPolicy}
                            onChange={e => setJoinPolicy(e.target.value as JoinPolicy)}
                            disabled={isPrivate}
                        >
                            <option value="open">Open (anyone can join)</option>
                            <option value="approval">Approval required</option>
                            <option value="invite-only">Invite only</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="maxMembers">Max Members (optional)</label>
                        <input
                            type="number"
                            id="maxMembers"
                            name="maxMembers"
                            min={2}
                            max={50}
                            placeholder="Leave blank for unlimited"
                        />
                    </div>
                </fieldset>
                <div className={styles.actions}>
                    <Link href="/teams">Cancel</Link>
                    <button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Creating team..." : "Create team"}
                    </button>
                </div>
            </form>
        </section>
    );
}