import type { Metadata } from "next";
import { constructMetadata } from "@/utils/metadata";

export const metadata: Metadata = constructMetadata({
	title: "Painel de Moderação",
	description: "Gerencie usuários, publicações, comentários e denúncias.",
});

export default function DashboardLayout({
											children,
										}: Readonly<{
	children: React.ReactNode;
}>) {
	return children;
}
