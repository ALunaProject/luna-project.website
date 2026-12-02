"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

// Redireciona quem não for ADMIN.
export function useRequireAdmin() {
	const { user, isLoading } = useAuth();
	const router = useRouter();

	const isAdmin = user?.role === "admin";

	useEffect(() => {
		if (isLoading) return;
		if (!user) router.replace("/login");
		else if (!isAdmin) router.replace("/");
	}, [isLoading, user, isAdmin, router]);

	return { isAdmin, isLoading };
}