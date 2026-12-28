"use client";
import ProfileView from "@/components/ProfileView/ProfileView";
import { useParams } from "next/navigation";

export default function DeveloperPage() {
    const params = useParams();
    const id = params.id?.toString();

    return <ProfileView userId={id} />
}