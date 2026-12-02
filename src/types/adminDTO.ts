// Espelham os DTOs de resposta do backend (nomes dos campos exatamente como o Jackson serializa).
// UserDTO continua vindo de "@/types/userDTO".

export interface PostAuthorDTO {
	// Não vi o PostAuthorDto.java; estes campos são os prováveis.
	id?: string;
	username?: string;
	profilePicUrl?: string | null;
}

export interface AdminPost {
	id: string;
	content: string;
	creation_date: string | null; // LocalDate: "2026-11-30"
	createdAt: string | null; // Instant: ISO 8601 (pode ser null em posts antigos)
	user_id: string; // id do autor (com underscore, igual ao DTO)
	tags: { id?: string | number; name?: string }[];
	author?: PostAuthorDTO;
}

export interface AdminComment {
	id: string;
	content: string;
	userId: string;
	username: string;
	profilePicUrl: string | null;
	targetType: string; // "POST", "GAME"...
	targetId: string;
	creationDate: string; // LocalDateTime, sem fuso
}

export interface AdminReport {
	id: string;
	description: string;
	userId: string; // quem denunciou
	username: string; // quem denunciou
	targetType: string;
	targetId: string;
	creationDate: string; // LocalDateTime, sem fuso
}