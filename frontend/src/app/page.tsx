"use client";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const {user} = useAuth();
  console.log(user);
  
  return (
    <h1>Hello World</h1>
  );
}
