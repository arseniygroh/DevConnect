"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, KeyboardEvent, useRef, useState } from "react";
import { Team } from "@/types";
import styles from "./TeamForm.module.css";

type JoinPolicy = "open" | "approval" | "invite-only";

type Props = {
    mode: "create" | "edit";
    initialTeam?: Team;
    initialAvatarUrl?: string | null;
    error?: string;
    isSubmitting: boolean;
    cancelHref?: string;
    onSubmit: (formData: FormData) => void | Promise<void>;
};

export default function TeamForm({mode, initialTeam, initialAvatarUrl, error, isSubmitting, cancelHref = "/teams", onSubmit}: Props) {
    const [tags, setTags] = useState<string[]>(initialTeam?.tags ?? []);
    const [tagInput, setTagInput] = useState("");

    const [openRoles, setOpenRoles] = useState<string[]>(initialTeam?.openRoles ?? []);
    const [roleInput, setRoleInput] = useState("");
    const [isPrivate, setIsPrivate] = useState(initialTeam?.isPrivate ?? false);
    const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>(initialTeam?.joinPolicy ?? "approval");
    const [isRecruiting, setIsRecruiting] = useState(initialTeam?.isRecruiting ?? true);
    const [preview, setPreview] = useState<string | null>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const [avatarError, setAvatarError] = useState("");

    const twoMb = 2 * 1024 * 1024;

    function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
    
        setAvatarError("");
    
        if (!file) {
            setPreview(null);
            return;
        }
    
        if (file.size > twoMb) {
            setAvatarError("Avatar must be smaller than 2 MB");
            e.target.value = "";
            setPreview(null);
            return;
        }
    
        setPreview(URL.createObjectURL(file));
    }

    function removeAvatar() {
        setPreview(null);

        if (avatarInputRef.current) {
            avatarInputRef.current.value = "";
        }
    }

    function addTag() {
        const cleaned = tagInput.trim();

        if (!cleaned || tags.length >= 8) return;

        if (!tags.some(t => t.toLowerCase() === cleaned.toLowerCase())) {
            setTags(prev => [...prev, cleaned]);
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

        if (!openRoles.some(r => r.toLowerCase() === cleaned.toLowerCase())) {
            setOpenRoles(prev => [...prev, cleaned]);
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

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        formData.set("tags", JSON.stringify(tags));
        formData.set("openRoles", JSON.stringify(openRoles));
        formData.set("isPrivate", String(isPrivate));
        formData.set("isRecruiting", String(isRecruiting));
        formData.set("joinPolicy", joinPolicy);

        await onSubmit(formData);
    }

    const displayedAvatar = preview ?? initialAvatarUrl ?? null;

    return (
        <section className={styles.root}>
            <header>
                <Link href={cancelHref} className={styles.back}>
                    Back to Teams
                </Link>
                <h2>{mode === "create" ? "Create a new Team" : "Edit Team"}</h2>
                <p>
                    {mode === "create"
                        ? "Set up your workspace, define what you're building, and invite collaborators."
                        : "Update your team's information and manage its settings."}
                </p>
            </header>
            {error && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
            <form className={styles.form} onSubmit={handleSubmit}>
                <fieldset>
                    <legend>Basic Info</legend>
                    <div className={styles.avatarField}>
                        {displayedAvatar ? (
                            <Image
                                src={displayedAvatar}
                                className={styles.preview}
                                unoptimized
                                alt="Team avatar preview"
                                width={96}
                                height={96}
                            />
                        ) : (
                            <div className={styles.previewEmpty}>
                                No image selected
                            </div>
                        )}
                        <label htmlFor="avatar">Team Avatar</label>
                        <input
                            ref={avatarInputRef}
                            id="avatar"
                            name="avatar"
                            type="file"
                            accept=".jpg,.jpeg,.png"
                            onChange={handleAvatarChange}
                        />
                        {avatarInputRef.current?.value && (
                            <button type="button" onClick={removeAvatar}>
                                Remove selected image
                            </button>
                        )}
                        {avatarError && (
                            <p role="alert" className={styles.error}>
                                {avatarError}
                            </p>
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
                            defaultValue={initialTeam?.name ?? ""}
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
                            defaultValue={initialTeam?.description ?? ""}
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
                                onChange={e => setTagInput(e.target.value)}
                                onKeyDown={handleTagKeyDown}
                                placeholder="Type a tag and press Enter"
                            />
                            <button
                                type="button"
                                onClick={addTag}
                                disabled={tags.length >= 8}
                            >
                                Add
                            </button>
                        </div>
                        {tags.length > 0 && (
                            <ul className={styles.chips}>
                                {tags.map(tag => (
                                    <li key={tag}>
                                        <span>{tag}</span>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${tag}`}
                                            onClick={() =>
                                                setTags(prev =>
                                                    prev.filter(t => t !== tag)
                                                )
                                            }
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
                                onChange={e => setRoleInput(e.target.value)}
                                onKeyDown={handleRoleKeyDown}
                                placeholder="Backend, UI/UX, DevOps"
                            />
                            <button type="button" onClick={addRole}>
                                Add
                            </button>
                        </div>
                        {openRoles.length > 0 && (
                            <ul className={styles.chips}>
                                {openRoles.map(role => (
                                    <li key={role}>
                                        <span>{role}</span>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${role}`}
                                            onClick={() =>
                                                setOpenRoles(prev =>
                                                    prev.filter(r => r !== role)
                                                )
                                            }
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
                            checked={isRecruiting}
                            onChange={e => setIsRecruiting(e.target.checked)}
                        />
                        <label htmlFor="isRecruiting">
                            Actively looking for teammates
                        </label>
                    </div>
                </fieldset>
                <fieldset>
                    <legend>Privacy & Membership</legend>
                    <div className={styles.radioGroup}>
                        <div className={styles.choice}>
                            <input
                                type="radio"
                                id="visibility-public"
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
                            value={joinPolicy}
                            onChange={e =>
                                setJoinPolicy(e.target.value as JoinPolicy)
                            }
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
                            min={Math.max(2, initialTeam?.members.length ?? 2)}
                            max={100}
                            placeholder="Leave blank for unlimited"
                            defaultValue={initialTeam?.maxMembers ?? ""}
                        />
                    </div>
                </fieldset>
                <div className={styles.actions}>
                    <Link href={cancelHref}>Cancel</Link>

                    <button type="submit" disabled={isSubmitting}>
                        {isSubmitting
                            ? mode === "create" ? "Creating team..." : "Saving changes..."
                            : mode === "create" ? "Create team" : "Save changes"}
                    </button>
                </div>
            </form>
        </section>
    );
}
