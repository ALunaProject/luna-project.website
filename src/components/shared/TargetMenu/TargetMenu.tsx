"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
	deleteTarget,
	reportTarget,
	type TargetType,
} from "@/services/targetServices";
import s from "./styles.module.scss";

const LABELS: Record<TargetType, string> = {
	POST: "post",
	COMMENT: "comentário",
	USER: "usuário",
};

interface TargetMenuProps {
	targetType: TargetType;
	targetId: string;
	ownerId: string;
	onDeleted?: () => void;
}

/**
 * Botão "..." com a lista de ações:
 * - Excluir {alvo}: só para o dono do conteúdo (nunca para o alvo "usuário")
 * - Denunciar {alvo}: para todos os outros usuários logados
 * Quem não está logado não vê nada.
 */
export function TargetMenu({
							   targetType,
							   targetId,
							   ownerId,
							   onDeleted,
						   }: TargetMenuProps) {
	const { user } = useAuth();
	const router = useRouter();
	const titleId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const dialogRef = useRef<HTMLDialogElement>(null);

	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [description, setDescription] = useState("");
	const [sent, setSent] = useState(false);
	const [closing, setClosing] = useState(false);
	const closeTimer = useRef<number | undefined>(undefined);

	// Fecha a lista ao clicar fora ou apertar Escape
	useEffect(() => {
		if (!open) return;
		const onMouseDown = (e: MouseEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", onMouseDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("mousedown", onMouseDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open]);

	function getToken(): string | undefined {
		if (typeof window === "undefined") return undefined
		return window.localStorage.getItem("token") ?? undefined
	}


	if (!user) return null;

	const label = LABELS[targetType];
	const isOwner = user.id === ownerId;
	const canDelete = isOwner && targetType !== "USER";
	const canReport = !isOwner;
	if (!canDelete && !canReport) return null;

	const handleDelete = async () => {
		if (!window.confirm(`Excluir este ${label}? Esta ação não pode ser desfeita.`))
			return;
		setBusy(true);
		setError(null);
		try {
			await deleteTarget(targetType, targetId, getToken());
			setOpen(false);
			onDeleted?.();
			// Server Components (ex.: lista de comentários) buscam os dados de novo
			router.refresh();
		} catch {
			setError("Não foi possível excluir. Tente novamente.");
		} finally {
			setBusy(false);
		}
	};

	const openReport = () => {
		setOpen(false);
		setError(null);
		setClosing(false);
		dialogRef.current?.showModal();
	};

	// Fecha com animação: aplica a classe .closing e só chama close() quando ela termina
	const requestClose = () => {
		const dialog = dialogRef.current;
		if (!dialog?.open) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			dialog.close();
			return;
		}
		setClosing(true);
		// plano B: se a animação não disparar o evento, fecha mesmo assim
		closeTimer.current = window.setTimeout(() => dialog.close(), 500);
	};

	const submitReport = async (e: FormEvent) => {
		e.preventDefault();
		setBusy(true);
		setError(null);
		try {
			await reportTarget(targetType, targetId, description.trim(), getToken());
			setDescription("");
			setSent(true);
		} catch {
			setError("Não foi possível enviar a denúncia. Tente novamente.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className={s.root} ref={rootRef}>
			<button
				type="button"
				className={s.trigger}
				aria-label={`Mais opções do ${label}`}
				aria-haspopup="menu"
				aria-expanded={open}
				onClick={() => {
					setError(null);
					setOpen((value) => !value);
				}}
			>
				<svg
					width="20"
					height="20"
					viewBox="0 0 24 24"
					fill="currentColor"
					aria-hidden="true"
				>
					<circle cx="5" cy="12" r="2" />
					<circle cx="12" cy="12" r="2" />
					<circle cx="19" cy="12" r="2" />
				</svg>
			</button>

			{open && (
				<div className={s.menu} role="menu">
					{canDelete && (
						<button
							type="button"
							role="menuitem"
							className={`${s.item} ${s.danger}`}
							disabled={busy}
							onClick={handleDelete}
						>
							Excluir {label}
						</button>
					)}
					{canReport && (
						<button
							type="button"
							role="menuitem"
							className={s.item}
							onClick={openReport}
						>
							Denunciar {label}
						</button>
					)}
					{error && (
						<p className={s.error} role="alert">
							{error}
						</p>
					)}
				</div>
			)}

			<dialog
				ref={dialogRef}
				className={`${s.dialog} ${closing ? s.closing : ""}`}
				aria-labelledby={titleId}
				// Esc também passa pela animação de saída
				onCancel={(e) => {
					e.preventDefault();
					requestClose();
				}}
				onAnimationEnd={(e) => {
					// ignora a animação do ::backdrop (pseudoElement preenchido) e a de entrada
					if (closing && !e.pseudoElement) dialogRef.current?.close();
				}}
				onClose={() => {
					window.clearTimeout(closeTimer.current);
					setClosing(false);
					setSent(false);
					setError(null);
				}}
			>
				{sent ? (
					<div className={s.dialogBody}>
						<h2 id={titleId}>Denúncia enviada</h2>
						<p>A equipe vai analisar o {label} denunciado.</p>
						<div className={s.dialogActions}>
							<button
								type="button"
								className={s.primary}
								onClick={requestClose}
							>
								Fechar
							</button>
						</div>
					</div>
				) : (
					<form className={s.dialogBody} onSubmit={submitReport}>
						<h2 id={titleId}>Denunciar {label}</h2>
						<label htmlFor={`${titleId}-description`}>
							Descreva o motivo da denúncia
						</label>
						<textarea
							id={`${titleId}-description`}
							rows={4}
							maxLength={500}
							required
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
						{error && (
							<p className={s.error} role="alert">
								{error}
							</p>
						)}
						<div className={s.dialogActions}>
							<button
								type="button"
								className={s.secondary}
								onClick={requestClose}
							>
								Cancelar
							</button>
							<button
								type="submit"
								className={s.primary}
								disabled={busy || !description.trim()}
							>
								Enviar denúncia
							</button>
						</div>
					</form>
				)}
			</dialog>
		</div>
	);
}