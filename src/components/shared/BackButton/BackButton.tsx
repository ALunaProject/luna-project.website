"use client"

import s from "./styles.module.scss"
import { useRouter } from "next/navigation"

export default function BackButton() {
	const router = useRouter()

	function handleBack() {
		if (window.history.length > 1) {
			router.back()
		} else {
			router.push("/")
		}
	}

	return (
		<button
			type="button"
			className={s.backButton}
			onClick={handleBack}
			aria-label="Voltar para a página anterior">
			<svg
				width="40"
				height="40"
				viewBox="8 5 8 14"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.3"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true">
				<path d="M15 18l-6-6 6-6" />
			</svg>
		</button>
	)
}