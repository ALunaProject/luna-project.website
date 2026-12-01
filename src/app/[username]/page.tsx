import { notFound } from "next/navigation"
import Sidebar from "@/components/layout/Sidebar/Sidebar"
import s from "./styles.module.scss"
import { getUserByUsername, getUserFavorites } from "@/services/userServices"
import { DEFAULT_AVATAR, DEFAULT_BANNER } from "@/utils/contants"
import EditingButton from "@/components/ui/EditinModal/EditingButton"
import EditableField from "@/components/ui/EditinModal/EditableField"
import InlineText from "@/components/ui/EditinModal/InlineText"
import ProfileAvatar from "@/components/ui/EditinModal/ProfileAvatar"
import ProfileBanner from "@/components/ui/EditinModal/ProfileBanner"
import { ProfileEditProvider } from "@/components/ui/EditinModal/ProfileEditContext"
import ListsWrapper from "@/components/layout/ListsWrapper/ListsWrapper"
import CommentSection from "@/components/layout/CommentSection/CommentSection"
import UserFavActions from "@/components/layout/UserFavActions/UserFavActions"
import { Suspense } from "react"
import {
	FavGamesSkeleton,
	ProfileListsSkeleton,
} from "@/components/ui/skeleton/Skeletons"
import { TargetMenu } from "@/components/shared/TargetMenu/TargetMenu";
import { Metadata } from "next";
import { constructMetadata } from "@/utils/metadata";
import BackButton from "@/components/shared/BackButton/BackButton";

export async function generateMetadata({
										   params,
									   }: UserPageProps): Promise<Metadata> {
	const { username: rawUsername } = await params

	let username: string

	try {
		username = decodeURIComponent(rawUsername)
	} catch {
		return constructMetadata({
			title: "Perfil não encontrado",
		})
	}

	return constructMetadata({
		title: `${username}`,
		description: `Confira o perfil de ${username}, seus jogos favoritos, listas e publicações.`,
	})
}

async function UserFavorites({userId}: {userId: string}) {
	const favorites = await getUserFavorites(userId)
	return <UserFavActions favorites={favorites}/>
}

export default async function UserPage({params}: UserPageProps) {
	const {username: rawUsername} = await params
	// o Next entrega o param codificado ("Eric%20Moreira"); sem decodificar o usuário não é achado e cai no 404
	let username: string
	try {
		username = decodeURIComponent(rawUsername)
	} catch {
		notFound()
	}
	const user = await getUserByUsername(username)

	if (!user) {
		notFound()
	}

	return (
		<ProfileEditProvider profileUser={user}>
			<main className={s.container}>
				<Sidebar/>
				<BackButton/>
				<section className={s.content}>
					<ProfileBanner
						bannerUrl={user.bannerUrl || DEFAULT_BANNER}
					/>
					<div className={s.separator}>
						<TargetMenu targetType="USER" targetId={user.id} ownerId={user.id}/>
					</div>
					<div className={s.userInfo}>
						<aside className={s.userInfoWrapper}>
							<div className={s.userProps}>
								<EditableField
									field="avatar"
									label="foto"
									placement="corner">
									<ProfileAvatar
										className={s.userPP}
										src={
											user.profilePicUrl || DEFAULT_AVATAR
										}
										alt={`${user.username}'s profilePic`}
									/>
								</EditableField>
								<InlineText
									field="username"
									as="h5"
									value={user.username}
									maxLength={30}
								/>
								<InlineText
									field="bio"
									as="p"
									multiline
									value={user.bio ?? ""}
									maxLength={255}
									placeholder="sem descrição, ainda"
								/>
								<EditingButton/>
							</div>
							<section className={s.userLists}>
								<h4>Lists</h4>
								<Suspense fallback={<ProfileListsSkeleton/>}>
									<ListsWrapper
										userId={user.id}
										username={user.username}
									/>
								</Suspense>
							</section>
						</aside>
						<aside className={s.userFavGames}>
							<h5>
								Favoritos de <span>{user.username}</span>
							</h5>
							<div className={s.favGamesWrapper}>
								<Suspense fallback={<FavGamesSkeleton/>}>
									<UserFavorites userId={user.id}/>
								</Suspense>
							</div>
						</aside>
					</div>

					<CommentSection targetId={user.id} type="profile"/>
				</section>
			</main>
		</ProfileEditProvider>
	)
}
