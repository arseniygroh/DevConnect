"use client";
import { useAuth } from "@/context/AuthContext";
import { Team, TeamsTab } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo, useCallback } from "react";
import { Code2 } from "lucide-react";
import { ClipLoader } from "react-spinners";
import Pagination from "@/components/Pagination/Pagination";
import Link from "next/link";
import styles from "./page.module.css";
import { Compass, Plus, Search, Users, X } from "lucide-react";
import TeamCard from "@/components/TeamCard/TeamCard";

export default function TeamsPage() {
    const [page, setPage] = useState(1);
    const {csrfToken, user} = useAuth();
    const [activeTab, setActiveTab] = useState<TeamsTab>("community");
    const [search, setSearch] = useState("");
    const [selectedTags, setSelectedTags] = useState<string[]>([]);

    if (!user && activeTab === "mine") throw new Error("Sorry, but you have to be logged in to view this page");

    const query = useQuery({
        queryKey: ['teams', page], 
        queryFn: async () => {
            const res = await fetch(`http://localhost:5000/teams?page=${page}&tab=${activeTab}`, {
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken
                }
            });
            const resData = await res.json();
            if (!res.ok) throw new Error(resData.error);
            return resData;
        },
        staleTime: 1000 * 60 * 5
    });

    if (query.isLoading) {
        return (
            <div className={styles.status} role="status" aria-live="polite">
                <ClipLoader size={48} color="#4f46e5" speedMultiplier={0.9} />
                <p>Fetching developers...</p>
            </div>
        );
    }

    if (query.isError) {
        return (
            <div className={styles.status}>
                <h3>Error Occurred</h3>
                <p>{query.error.message}</p>
            </div>
        );
    }

    const teams: Team[] = query.data.teams;

    const handleNext = useCallback(() => setPage(prev => prev + 1), []);
    const handlePrev = useCallback(() => setPage(prev => prev - 1), []);

    const handleSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };
    
    const toggleTag = (tag: string) => {
        setSelectedTags(current =>
            current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag]
        );
        setPage(1);
    };

    const myTeams = useMemo(() => {
        return teams.filter(team =>
            team.ownerId === user?._id ||
            team.members.some(member => member.userId === user?._id)
        );
    }, [teams, user?._id]);

    const communityTeams = useMemo(() => {
        return teams.filter(team => !team.isPrivate);
    }, [teams]);

    const availableTags = useMemo(() => {
        const tags = new Set<string>();

        [...myTeams, ...communityTeams].forEach(team => {
            team.tags.forEach(tag => tags.add(tag));
        });

        return Array.from(tags).sort((a, b) => a.localeCompare(b));
    }, [myTeams, communityTeams]);


    const currentTeams = activeTab === "mine" ? myTeams : communityTeams;

    const filteredTeams = useMemo(() => {
        const query = search.trim().toLowerCase();

        return currentTeams.filter(team => {
            const matchesSearch = !query ||
                team.name.toLowerCase().includes(query) ||
                team.description.toLowerCase().includes(query);

            const matchesTags =
                selectedTags.length === 0 ||
                selectedTags.some(tag => team.tags.includes(tag));

            return matchesSearch && matchesTags;
        });
    }, [currentTeams, search, selectedTags]);

    if (!filteredTeams || filteredTeams.length === 0) {
        return (
            <div className={styles.status}>
                <Code2 size={40} />
                <h3>No teams found</h3>
                <p>There are no teams to display yet.</p>
            </div>
        );
    }


    const clearFilters = () => {
        setSearch("");
        setSelectedTags([]);
        setPage(1);
    };

    return (
        <>
        <header>
            <div>
                <h1>Teams</h1>
                <p>
                    Find people to collaborate with, share ideas, and build something together.
                </p>
            </div>
            <Link href="/teams/new">
                <Plus size={18} />
                Create team
            </Link>
        </header>
        <div role="tablist">
            <button
                type="button"
                role="tab"
                aria-selected={activeTab === "mine"}
                onClick={() => setActiveTab("mine")}
            >
                <Users size={17} />
                My Teams
                <span>{myTeams.length}</span>
            </button>

            <button
                type="button"
                role="tab"
                aria-selected={activeTab === "community"}
                onClick={() => setActiveTab("community")}
            >
                <Compass size={17} />
                Explore
                <span>{communityTeams.length}</span>
            </button>
        </div>
        <section>
            <div>
                <Search size={19} />
                <input
                    type="search"
                    placeholder="Search teams by name or description..."
                    value={search}
                    onChange={e => handleSearch(e.target.value)}
                    aria-label="Search teams"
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

            <span>
                {filteredTeams.length} {filteredTeams.length === 1 ? "team" : "teams"}
            </span>
        </section>
        {availableTags.length > 0 && (
            <section>
                <span>Filter by tag</span>
                <div>
                    {availableTags.map(tag => (
                        <button
                            type="button"
                            key={tag}
                            onClick={() => toggleTag(tag)}
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            </section>
        )}
        <section role="tabpanel">
            {filteredTeams.map(team => {
                return (
                    <TeamCard team={team} currentUserId={user!._id} activeTab={activeTab} />
                );
            })}
        </section>
        <Pagination 
            page={page} 
            totalPages={query.data.totalPages}  
            hasNext={query.data.hasNext}
            hasPrevious={query.data.hasPrevious}
            handleNext={handleNext}
            handlePrev={handlePrev}
        />
        </>
    );
}