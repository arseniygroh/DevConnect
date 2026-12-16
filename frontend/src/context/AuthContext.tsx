"use client";
import { User } from "@/types";
import { createContext, useContext, useState, useEffect, ReactNode, Dispatch, SetStateAction, useCallback } from "react";

type AuthContextValue = {
    user: User | null;
    setUser: Dispatch<SetStateAction<User | null>>;
    loading: boolean;
    logout: () => void;
    reHydrateUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const reHydrateUser = useCallback(async (showGlobalLoading = false) => {
        if (showGlobalLoading) setLoading(true);
        try {
            const res = await fetch("http://localhost:5000/me", {credentials: "include"});
            setUser(res.ok ? await res.json() : null);
        } catch {
            setUser(null);
        } finally {
            if (showGlobalLoading) setLoading(false);
        }
    }, []);
      
    useEffect(() => {
        reHydrateUser(true);
    }, [reHydrateUser]);
      

    function logout() {
        if (!user) return;

        fetch("http://localhost:5000/logout", {method: "POST", credentials: "include"})
        .then(res => res.json())
        .then(data => {
            if (data.hasOwnProperty("error")) {
                alert(data.error);
                return;
            }
            setUser(null);
        })
        .catch(err => alert("Something wrong with your connection"))
    }


    return (
        <AuthContext.Provider value={{user, setUser, loading, logout, reHydrateUser}}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
  
