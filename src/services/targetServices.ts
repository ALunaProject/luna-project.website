import { api } from "@/utils/api";
import { deleteComment } from "@/services/commentsServices";

export type TargetType = "POST" | "COMMENT" | "USER";

const TARGET_ENDPOINTS: Record<string, string> = {
	POST: "/api/post",
	COMMENT: "/api/comments",
	USER: "/api/users",
};

// se o token vier, vai no header; se não, a api cuida da autenticação.
const authHeaders = (token?: string) =>
	token ? { Authorization: `Bearer ${token}` } : undefined;

export const canDeleteTarget = (targetType: string) =>
	targetType.toUpperCase() in TARGET_ENDPOINTS;

export async function deleteTarget(
	targetType: string,
	targetId: string,
	token?: string,
): Promise<void> {
	const type = targetType.toUpperCase();
	const endpoint = TARGET_ENDPOINTS[type];
	if (!endpoint) throw new Error(`Tipo de alvo não suportado: ${targetType}`);

	if (type === "COMMENT") {
		if (!(await deleteComment(targetId, token)))
			throw new Error("Falha ao deletar comentário");
		return;
	}

	await api.delete(`${endpoint}/${targetId}`, { headers: authHeaders(token) });
}

export const reportTarget = (
	targetType: TargetType,
	targetId: string,
	description: string,
	token?: string,
) =>
	api
		.post(
			`/api/reports/${targetType}/${targetId}`,
			{ description },
			{ headers: authHeaders(token) },
		)
		.then((r) => r.data);