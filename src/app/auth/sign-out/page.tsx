"use client";
import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";
export default function SignOutPage(){const router=useRouter();useEffect(()=>{authClient.signOut().then(()=>{router.replace("/auth/sign-in");router.refresh();});},[router]);return <main className="min-h-screen bg-[#090d16] text-white grid place-items-center">Signing out…</main>;}
