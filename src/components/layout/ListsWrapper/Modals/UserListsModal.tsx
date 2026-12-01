"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { createPortal } from "react-dom"
import s from "../styles.module.scss"
import { ListsDTO } from "@/types/UserLIstsDTO"
import { useDialog } from "@/hooks/useDialog"
import Button from "@/components/ui/Button/Button"
import ListModal from "@/components/layout/ListsWrapper/Modals/ListModal"
import Skeleton from "@/components/ui/skeleton/Skeleton"

export interface FavoritesOption {
	count: number
	max: number
	isGameIn: boolean
	onAdd: () => void | Promise<void>
}

interface UserListsModalProps {
	open: boolean
	onClose: () => void
	lists: ListsDTO[]
	loading?: boolean
	onListsChange?: () => void
	canCreate?: boolean
	onAddToList?: (list: ListsDTO) => void | Promise<void>
	onRemoveFromList?: (list: ListsDTO) => void | Promise<void>
	isGameInList?: (list: ListsDTO) => boolean
	favorites?: FavoritesOption
}

export default function UserListsModal({
										   open,
										   onClose,
										   lists,
										   loading = false,
										   onListsChange,
										   canCreate = true,
										   onAddToList,
										   onRemoveFromList,
										   isGameInList,
										   favorites
									   }: UserListsModalProps) {
	const router = useRouter()
	const dialogRef = useDialog(open)
	const wasOpen = useRef(false)
	const [createOpen, setCreateOpen] = useState(false)
	const [addingId, setAddingId] = useState<string | null>(null)
	const [removingId, setRemovingId] = useState<string | null>(null)

	const [mounted, setMounted] = useState(false)
	useEffect(() => setMounted(true), [])

	useEffect(() => {
		if (wasOpen.current && !open) router.refresh()
		wasOpen.current = open
	}, [open, router])

	if (!mounted) return null

	async function handleAdd(list: ListsDTO) {
		if (!onAddToList) return
		setAddingId(list.id)
		try {
			await onAddToList(list)
		} finally {
			setAddingId(null)
		}
	}

	async function handleRemove(list: ListsDTO) {
		if (!onRemoveFromList) return
		setRemovingId(list.id)
		try {
			await onRemoveFromList(list)
		} finally {
			setRemovingId(null)
		}
	}

	async function handleAddFavorite() {
		if (!favorites) return
		setAddingId("favorites")
		try {
			await favorites.onAdd()
		} finally {
			setAddingId(null)
		}
	}

	const favoritesFull = favorites ? favorites.count >= favorites.max : false
	const busy = addingId !== null || removingId !== null

	return createPortal(
		<dialog
			ref={dialogRef}
			className={s.dialog}
			onClose={onClose}
			onClick={e => {
				e.stopPropagation()
				if (e.target === e.currentTarget) onClose()
			}}>
			<div className={s.userListsContent}>
				<h2>{onAddToList ? "Adicionar à lista" : "Listas"}</h2>

				{loading && (
					<ul
						className={s.userLists}
						aria-busy="true"
						aria-label="Carregando listas">
						{[0, 1, 2, 3].map(n => (
							<li key={n} className={s.userListItem} aria-hidden="true">
								<div className={s.userListInfo}>
									<Skeleton width={110} height={16} />
									<Skeleton width={70} height={12} />
								</div>
								<Skeleton
									width={90}
									height={32}
									style={{ borderRadius: 5 }}
								/>
							</li>
						))}
					</ul>
				)}

				{!loading && favorites && (
					<li className={s.userListItem}>
						<div className={s.userListInfo}>
							<span>Favoritos</span>
							<span className={s.userListCount}>
                               {favorites.count}/{favorites.max} jogos
                            </span>
						</div>
						<Button
							className={s.userListAddBtn}
							type="button"
							aria-label="Adicionar jogo aos favoritos"
							label={
								favorites.isGameIn
									? "Adicionado"
									: addingId === "favorites"
										? "Adicionando..."
										: favoritesFull
											? "Limite atingido"
											: "Adicionar"
							}
							icon={
								favorites.isGameIn ||
								favoritesFull ||
								addingId === "favorites"
									? undefined
									: "AddIcon"
							}
							disabled={
								favorites.isGameIn ||
								favoritesFull ||
								busy
							}
							onClick={handleAddFavorite}
						/>
					</li>
				)}

				{loading ? null : lists.length > 0 ? (
					<ul className={s.userLists}>
						{lists.map(list => {
							const alreadyIn = isGameInList?.(list) ?? false
							const adding = addingId === list.id
							const removing = removingId === list.id

							return (
								<li key={list.id} className={s.userListItem}>
									<div className={s.userListInfo}>
										<span>{list.name}</span>
										<span className={s.userListCount}>
											{list.games.length}{" "}
											{list.games.length === 1
												? "jogo"
												: "jogos"}
										</span>
									</div>

									<div className={s.userListActions}>
										{onAddToList && (
											<Button
												className={s.userListAddBtn}
												type="button"
												aria-label={`Adicionar jogo à lista ${list.name}`}
												label={
													alreadyIn
														? "Adicionado"
														: adding
															? "Adicionando..."
															: "Adicionar"
												}
												icon={
													alreadyIn || adding
														? undefined
														: "AddIcon"
												}
												disabled={alreadyIn || busy}
												onClick={() => handleAdd(list)}
											/>
										)}

										{onRemoveFromList && alreadyIn && (
											<Button
												className={s.userListRemoveBtn}
												type="button"
												aria-label={`Remover jogo da lista ${list.name}`}
												label={
													removing
														? "Removendo..."
														: "Remover"
												}
												disabled={busy}
												onClick={() => handleRemove(list)}
											/>
										)}
									</div>
								</li>
							)
						})}
					</ul>
				) : (
					<p>Nenhuma lista até o momento</p>
				)}

				<div className={s.actions}>
					<Button label="Fechar" type="button" onClick={onClose}/>
					{canCreate && (
						<Button
							label="Nova lista"
							icon="AddIcon"
							type="button"
							onClick={() => setCreateOpen(true)}
						/>
					)}
				</div>
			</div>
			<ListModal
				mode="create"
				open={createOpen}
				onClose={() => {
					setCreateOpen(false)
					onListsChange?.()
				}}
			/>
		</dialog>,
		document.body,
	)
}