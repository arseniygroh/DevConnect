"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Code2, Compass, Plus, Search, Users, X } from "lucide-react";
import { ClipLoader } from "react-spinners";
import { useAuth } from "@/context/AuthContext";
import { Team, TeamsTab } from "@/types";
import Pagination from "@/components/Pagination/Pagination";
import TeamCard from "@/components/TeamCard/TeamCard";
import styles from "./page.module.css";

interface TeamsResponse {
    teams: Team[];
    total?: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
}

export default function TeamsPage() {
    const [page, setPage] = useState(1);
    const [activeTab, setActiveTab] = useState<TeamsTab>("community");
    const [search, setSearch] = useState("");
    const [selectedTags, setSelectedTags] = useState<string[]>([]);

    const {csrfToken, user} = useAuth();

    const needsAuthForMine = activeTab === "mine" && !user;

    if (needsAuthForMine) throw new Error("Sorry, but you have to be logged in to view this page");

    const query = useQuery<TeamsResponse>({
        queryKey: ["teams", activeTab, page, search.trim(), selectedTags],
        enabled: !needsAuthForMine,
        placeholderData: keepPreviousData,
        queryFn: async () => {
            const params = new URLSearchParams();
            params.set("tab", activeTab);
            params.set("page", String(page));

            if (search.trim()) {
                params.set("search", search.trim());
            }

            selectedTags.forEach((tag) => {
                params.append("tag", tag);
            });

            const res = await fetch(`http://localhost:5000/teams?${params.toString()}`, {
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            });

            const resData = await res.json();

            if (!res.ok) {
                throw new Error(resData.error || "Failed to load teams");
            }

            return resData;
        },
        staleTime: 1000 * 60 * 5,
    });

    const tagsQuery = useQuery<string[]>({
        queryKey: ["team-tags"],
        queryFn: async () => {
            const res = await fetch("http://localhost:5000/teams/tags", {
                credentials: "include",
            });
            if (!res.ok) return [];
            const data = await res.json();
            return data.tags ?? [];
        },
        staleTime: 1000 * 60 * 10,
    });

    const availableTags = tagsQuery.data ?? [];
    const teams = query.data?.teams ?? [];
    const totalCount = query.data?.total ?? teams.length;
    const hasActiveFilters = search.trim().length > 0 || selectedTags.length > 0;

    const handleNext = useCallback(() => setPage((prev) => prev + 1), []);
    const handlePrev = useCallback(() => setPage((prev) => Math.max(1, prev - 1)), []);

    const handleTabChange = (tab: TeamsTab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const handleSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    const toggleTag = (tag: string) => {
        setSelectedTags((current) =>
            current.includes(tag)
                ? current.filter((item) => item !== tag)
                : [...current, tag]
        );
        setPage(1);
    };

    const clearFilters = () => {
        setSearch("");
        setSelectedTags([]);
        setPage(1);
    };

    return (
        <div className={styles.container}>
            <header className={styles.heading}>
                <div>
                    <h1>Teams</h1>
                    <p>
                        Find people to collaborate with, share ideas, and build something together.
                    </p>
                </div>
                <Link className={styles.primaryLink} href="/teams/new">
                    <Plus size={18} />
                    Create team
                </Link>
            </header>
            <div className={styles.tabs} role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "mine"}
                    onClick={() => handleTabChange("mine")}
                >
                    <Users size={17} />
                    My Teams
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "community"}
                    onClick={() => handleTabChange("community")}
                >
                    <Compass size={17} />
                    Explore
                </button>
            </div>
            <section className={styles.toolbar}>
                <div className={styles.search}>
                    <Search size={19} />
                    <input
                        type="search"
                        placeholder="Filter teams by name or description..."
                        value={search}
                        onChange={(e) => handleSearch(e.target.value)}
                        aria-label="Filter teams"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => handleSearch("")}
                            aria-label="Clear search"
                        >
                            <X size={17} />
                        </button>
                    )}
                </div>
                {hasActiveFilters && (
                    <button  className={styles.textButton} type="button" onClick={clearFilters}>
                        Clear filters
                    </button>
                )}
                {!needsAuthForMine && !query.isLoading && !query.isError && (
                    <span>
                        {totalCount} {totalCount === 1 ? "team" : "teams"}
                    </span>
                )}
            </section>
            {availableTags.length > 0 && (
                <section className={styles.tagFilter}>
                    <span>Filter by tag</span>
                    <div className={styles.tagList}>
                        {availableTags.map((tag) => {
                            const isSelected = selectedTags.includes(tag);
                            return (
                                <button
                                    type="button"
                                    key={tag}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleTag(tag)}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}
            <section role="tabpanel" className={styles.list}>
                {query.isLoading ? (
                    <div className={styles.status} role="status" aria-live="polite">
                        <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                        <p>Fetching teams...</p>
                    </div>
                ) : query.isError ? (
                    <div className={styles.status}>
                        <h3>Error Occurred</h3>
                        <p>{query.error.message}</p>
                    </div>
                ) : teams.length === 0 ? (
                    <div className={styles.status}>
                        <Code2 size={40} />
                        <h3>No teams found</h3>
                        <p>
                            {hasActiveFilters
                                ? "Try adjusting your search or selected tags."
                                : activeTab === "mine"
                                  ? "You haven't joined any teams yet."
                                  : "There are no teams to display yet."}
                        </p>
                        {hasActiveFilters ? (
                            <button type="button" onClick={clearFilters}>
                                Clear filters
                            </button>
                        ) : (
                            <Link href="/teams/new">Create your first team</Link>
                        )}
                    </div>
                ) : (
                    teams.map((team) => (
                        <TeamCard
                            key={team._id}
                            team={team}
                            currentUserId={user?._id ?? ""}
                            activeTab={activeTab}
                        />
                    ))
                )}
            </section>
            {!needsAuthForMine && query.data && teams.length > 0 && (
                <Pagination
                    page={page}
                    totalPages={query.data.totalPages}
                    hasNext={query.data.hasNext}
                    hasPrevious={query.data.hasPrevious}
                    handleNext={handleNext}
                    handlePrev={handlePrev}
                />
            )}
        </div>
    );
}