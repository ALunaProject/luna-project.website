import { api } from "@/utils/api";
import type { AdminComment, AdminPost, AdminReport } from "@/types/adminDTO";
import { canDeleteTarget, deleteTarget } from "@/services/targetServices";

export { canDeleteTarget };

export const adminServices = {
	getUsers: () => api.get<UserDTO[]>("/api/users").then((r) => r.data),

	getPosts: () => api.get<AdminPost[]>("/api/post").then((r) => r.data),

	getCommentsByUser: (userId: string) =>
		api
			.get<AdminComment[]>(`/api/users/${userId}/comments`)
			.then((r) => r.data),

	deletePost: (id: string) =>
		api.delete<string>(`/api/post/${id}`).then((r) => r.data),

	deleteComment: (id: string) =>
		api.delete<string>(`/api/comments/${id}`).then((r) => r.data),

	deleteTarget,

	// GET e DELETE em /api/reports exigem ROLE ADMIN no backend
	getReports: () => api.get<AdminReport[]>("/api/reports").then((r) => r.data),

	deleteReport: (id: string) =>
		api.delete<string>(`/api/reports/${id}`).then((r) => r.data),
};