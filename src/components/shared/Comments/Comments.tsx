import s from "./styles.module.scss"
import UserProfile from "@/components/shared/UserProfile/UserProfile"
import { getUserByID } from "@/services/userServices"
import { DEFAULT_AVATAR } from "@/utils/contants"
import { CommentDTO } from "@/types/commentsDTO"
import { TargetMenu } from "@/components/shared/TargetMenu/TargetMenu";

export default async function Comments(comment: CommentDTO) {
	const user = await getUserByID(comment.userId)

	if (!user) {
		return null
	}

	return (
		<div className={s.commentsContainer}>
			<div className={s.commentsContent}>
				<UserProfile
					username={user.username}
					userPP={user.profilePicUrl || DEFAULT_AVATAR}
				/>
				<p>{comment.content}</p>
			</div>
			<TargetMenu
				targetType="COMMENT"
				targetId={comment.id}
				ownerId={comment.userId}
			/>
		</div>
	)
}
