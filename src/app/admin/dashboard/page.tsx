"use client";

import { useEffect, useMemo, useState } from "react";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { adminServices, canDeleteTarget } from "@/services/adminServices";
import type { AdminComment, AdminPost, AdminReport } from "@/types/adminDTO";
import s from "./styles.module.scss";

type Tab = "comments" | "posts" | "users" | "reports";

type CommentsState =
	| { status: "loading" }
	| { status: "error" }
	| { status: "ok"; data: AdminComment[] };

const TABS: { id: Tab; label: string }[] = [
	{ id: "comments", label: "Comentários" },
	{ id: "posts", label: "Posts" },
	{ id: "users", label: "Usuários" },
	{ id: "reports", label: "Denúncias" },
];

const TARGET_LABELS: Record<string, { name: string; confirm: string }> = {
	POST: { name: "post", confirm: "Excluir o post denunciado?" },
	COMMENT: { name: "comentário", confirm: "Excluir o comentário denunciado?" },
	USER: {
		name: "usuário",
		confirm: "Excluir o usuário denunciado? Esta ação não pode ser desfeita.",
	},
};

const isAdminRole = (role?: string | null) =>
	String(role ?? "").toUpperCase() === "ADMIN";

const formatDate = (value?: string | null) => {
	if (!value) return "—";
	if (/^\d{4}-\d{2}-\d{2}$/.test(value))
		return new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" });
	return new Date(value).toLocaleString("pt-BR");
};

export default function AdminDashboardPage() {
	const { isAdmin, isLoading } = useRequireAdmin();

	const [tab, setTab] = useState<Tab>("comments");
	const [query, setQuery] = useState("");

	const [users, setUsers] = useState<UserDTO[]>([]);
	const [posts, setPosts] = useState<AdminPost[]>([]);
	const [reports, setReports] = useState<AdminReport[]>([]);
	const [commentsByUser, setCommentsByUser] = useState<
		Record<string, CommentsState>
	>({});

	const [loaded, setLoaded] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!isAdmin) return;

		Promise.all([
				adminServices.getUsers(),
				adminServices.getPosts(),
				adminServices.getReports(),
			])
			.then(([u, p, r]) => {
				setUsers(u);
				setPosts(p);
				setReports(r);
			})
			.catch(() =>
				setError("Não foi possível carregar os dados. Tente novamente."),
			)
			.finally(() => setLoaded(true));
	}, [isAdmin]);

	const filteredUsers = useMemo(() => {
		const q = query.trim().toLowerCase();
		return q
			? users.filter((u) => u.username.toLowerCase().includes(q))
			: users;
	}, [users, query]);

	const postsByUser = useMemo(() => {
		const map = new Map<string, AdminPost[]>();
		for (const post of posts) {
			map.set(post.user_id, [...(map.get(post.user_id) ?? []), post]);
		}
		return map;
	}, [posts]);

	const loadComments = async (userId: string) => {
		if (commentsByUser[userId]) return;
		setCommentsByUser((prev) => ({ ...prev, [userId]: { status: "loading" } }));
		try {
			const data = await adminServices.getCommentsByUser(userId);
			setCommentsByUser((prev) => ({ ...prev, [userId]: { status: "ok", data } }));
		} catch {
			setCommentsByUser((prev) => ({ ...prev, [userId]: { status: "error" } }));
		}
	};

	const dismissReport = async (id: string) => {
		if (!window.confirm("Dispensar esta denúncia?")) return;
		try {
			await adminServices.deleteReport(id);
			setReports((prev) => prev.filter((r) => r.id !== id));
		} catch {
			setError("Não foi possível dispensar a denúncia.");
		}
	};

	const forgetUser = (userId: string) => {
		setUsers((prev) => prev.filter((u) => u.id !== userId));
		setPosts((prev) => prev.filter((p) => p.user_id !== userId));
		setCommentsByUser((prev) => {
			const { [userId]: _removed, ...rest } = prev;
			return rest;
		});
	};

	const purgeReportsOf = async (type: string, targetId: string) => {
		const related = reports.filter(
			(r) => r.targetType.toUpperCase() === type && r.targetId === targetId,
		);
		await Promise.allSettled(
			related.map((r) => adminServices.deleteReport(r.id)),
		);
		setReports((prev) =>
			prev.filter((r) => !related.some((x) => x.id === r.id)),
		);
	};

	const deleteUser = async (user: UserDTO) => {
		if (
			!window.confirm(
				`Excluir o usuário ${user.username}? Esta ação não pode ser desfeita.`,
			)
		)
			return;
		setError(null);

		try {
			await adminServices.deleteTarget("USER", user.id);
		} catch {
			setError("Não foi possível excluir o usuário.");
			return;
		}

		forgetUser(user.id);
		await purgeReportsOf("USER", user.id);
	};

	const deleteReportedTarget = async (report: AdminReport) => {
		const type = report.targetType.toUpperCase();
		if (!window.confirm(TARGET_LABELS[type]?.confirm ?? "Excluir o item denunciado?"))
			return;
		setError(null);

		try {
			await adminServices.deleteTarget(type, report.targetId);
		} catch {
			setError("Não foi possível excluir o item denunciado.");
			return;
		}

		// Mantém as outras abas coerentes com o que acabou de sair do backend
		if (type === "POST") {
			setPosts((prev) => prev.filter((p) => p.id !== report.targetId));
		}
		if (type === "COMMENT") {
			setCommentsByUser((prev) =>
				Object.fromEntries(
					Object.entries(prev).map(([userId, state]) => [
						userId,
						state.status === "ok"
							? {
								status: "ok" as const,
								data: state.data.filter((c) => c.id !== report.targetId),
							}
							: state,
					]),
				),
			);
		}
		if (type === "USER") forgetUser(report.targetId);

		await purgeReportsOf(type, report.targetId);
	};

	const deleteComment = async (userId: string, commentId: string) => {
		if (!window.confirm("Excluir este comentário?")) return;
		setError(null);
		try {
			await adminServices.deleteComment(commentId);
			setCommentsByUser((prev) => {
				const current = prev[userId];
				if (current?.status !== "ok") return prev;
				return {
					...prev,
					[userId]: {
						status: "ok",
						data: current.data.filter((c) => c.id !== commentId),
					},
				};
			});
		} catch {
			setError("Não foi possível excluir o comentário.");
		}
	};

	const deletePost = async (postId: string) => {
		if (!window.confirm("Excluir este post?")) return;
		setError(null);
		try {
			await adminServices.deletePost(postId);
			setPosts((prev) => prev.filter((p) => p.id !== postId));
		} catch {
			setError("Não foi possível excluir o post.");
		}
	};

	if (isLoading || !isAdmin) {
		return <p className={s.status}>Verificando permissão…</p>;
	}

	const usersWithPosts = filteredUsers.filter((u) => postsByUser.has(u.id));

	return (
		<main className={s.page}>
			<header className={s.header}>
				<h1>Painel de moderação</h1>
				<p>
					{users.length} usuários · {posts.length} posts · {reports.length}{" "}
					denúncias
				</p>
			</header>

			<div className={s.toolbar}>
				<div className={s.tabs} role="tablist" aria-label="Seções">
					{TABS.map(({ id, label }) => (
						<button
							key={id}
							type="button"
							role="tab"
							id={`tab-${id}`}
							aria-selected={tab === id}
							aria-controls={`panel-${id}`}
							className={s.tab}
							onClick={() => setTab(id)}
						>
							{label}
							{id === "reports" && reports.length > 0 && (
								<span className={s.badge}>{reports.length}</span>
							)}
						</button>
					))}
				</div>

				{tab !== "reports" && (
					<input
						type="search"
						className={s.search}
						placeholder="Buscar usuário"
						aria-label="Buscar usuário"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				)}
			</div>

			{error && (
				<p className={s.error} role="alert">
					{error}
				</p>
			)}

			{!loaded ? (
				<p className={s.status}>Carregando dados…</p>
			) : (
				<section
					role="tabpanel"
					id={`panel-${tab}`}
					aria-labelledby={`tab-${tab}`}
				>
					{tab === "comments" && (
						<>
							{filteredUsers.length === 0 && (
								<p className={s.empty}>Nenhum usuário encontrado.</p>
							)}
							{filteredUsers.map((user) => {
								const state = commentsByUser[user.id];
								return (
									<details
										key={user.id}
										className={s.group}
										onToggle={(e) => {
											if ((e.currentTarget as HTMLDetailsElement).open)
												loadComments(user.id);
										}}
									>
										<summary>
											<span className={s.userName}>{user.username}</span>
											{state?.status === "ok" && (
												<span className={s.count}>
													{state.data.length} comentários
												</span>
											)}
										</summary>

										{state?.status === "loading" && (
											<p className={s.status}>Carregando…</p>
										)}
										{state?.status === "error" && (
											<p className={s.error}>
												Erro ao carregar os comentários deste usuário.
											</p>
										)}
										{state?.status === "ok" &&
											(state.data.length === 0 ? (
												<p className={s.empty}>
													Este usuário não tem comentários.
												</p>
											) : (
												<ul className={s.items}>
													{state.data.map((c) => (
														<li key={c.id} className={s.item}>
															<div className={s.itemBody}>
																<p>{c.content}</p>
																<small>
																	{c.targetType}, {formatDate(c.creationDate)}
																</small>
															</div>
															<button type="button" className={s.danger} onClick={() => deleteComment(user.id, c.id)}>
																Excluir
															</button>
														</li>
													))}
												</ul>
											))}
									</details>
								);
							})}
						</>
					)}

					{tab === "posts" && (
						<>
							{usersWithPosts.length === 0 && (
								<p className={s.empty}>Nenhum post encontrado.</p>
							)}
							{usersWithPosts.map((user) => {
								const userPosts = postsByUser.get(user.id) ?? [];
								return (
									<details key={user.id} className={s.group}>
										<summary>
											<span className={s.userName}>{user.username}</span>
											<span className={s.count}>
												{userPosts.length} posts
											</span>
										</summary>
										<ul className={s.items}>
											{userPosts.map((p) => (
												<li key={p.id} className={s.item}>
													<div className={s.itemBody}>
														<p>{p.content}</p>
														<small>
															{formatDate(p.createdAt ?? p.creation_date)}
														</small>
													</div>
													<button type="button" className={s.danger} onClick={() => deletePost(p.id)}>
														Excluir
													</button>
												</li>
											))}
										</ul>
									</details>
								);
							})}
						</>
					)}

					{tab === "users" && (
						<>
							{filteredUsers.length === 0 && (
								<p className={s.empty}>Nenhum usuário encontrado.</p>
							)}
							{filteredUsers.length > 0 && (
								<ul className={`${s.items} ${s.userList}`}>
									{filteredUsers.map((u) => (
										<li key={u.id} className={s.item}>
											<div className={s.itemBody}>
												<strong>{u.username}</strong>
												<small>
													{u.email}, {postsByUser.get(u.id)?.length ?? 0} posts
												</small>
											</div>
											{isAdminRole(u.role) ? (
												<small>Administrador</small>
											) : (
												<button
													type="button"
													className={s.danger}
													onClick={() => console.log("Ainda não zé, precisa trata no back pra n quebrar tudo")}
												>
													Excluir usuário
												</button>
											)}
										</li>
									))}
								</ul>
							)}
						</>
					)}

					{tab === "reports" &&
						(reports.length === 0 ? (
							<p className={s.empty}>Nenhuma denúncia pendente.</p>
						) : (
							<div className={s.tableWrap}>
								<table className={s.table}>
									<thead>
									<tr>
										<th>Alvo</th>
										<th>Denunciante</th>
										<th>Descrição</th>
										<th>Data</th>
										<th>
											<span className={s.srOnly}>Ações</span>
										</th>
									</tr>
									</thead>
									<tbody>
									{reports.map((r) => (
										<tr key={r.id}>
											<td>
												{r.targetType}
												<small>{r.targetId}</small>
											</td>
											<td>{r.username}</td>
											<td>{r.description}</td>
											<td>{formatDate(r.creationDate)}</td>
											<td>
												<div className={s.actions}>
													<button
														type="button"
														className={s.secondary}
														onClick={() => dismissReport(r.id)}
													>
														Dispensar denúncia
													</button>
													{canDeleteTarget(r.targetType) && (
														<button
															type="button"
															className={s.danger}
															onClick={() => deleteReportedTarget(r)}
														>
															Excluir {TARGET_LABELS[r.targetType.toUpperCase()]?.name}
														</button>
													)}
												</div>
											</td>
										</tr>
									))}
									</tbody>
								</table>
							</div>
						))}
				</section>
			)}
		</main>
	);
}