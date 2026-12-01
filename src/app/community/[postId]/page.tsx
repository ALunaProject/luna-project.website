import {PostPageResponse} from "@/types/postsDTO"
import {getPostById} from "@/services/postsService"
import {notFound} from "next/navigation"
import s from "./styles.module.scss"
import CommentSection from "@/components/layout/CommentSection/CommentSection"
import Sidebar from "@/components/layout/Sidebar/Sidebar"
import PostCard from "@/components/shared/PostCard/PostCard"
import Banner from "@/components/ui/Banner/Banner"
import {DEFAULT_BANNER} from "@/utils/contants"
import { Metadata } from "next";
import { constructMetadata } from "@/utils/metadata";
import BackButton from "@/components/shared/BackButton/BackButton";

export async function generateMetadata({
                                           params,
                                       }: PostPageResponse): Promise<Metadata> {
    const { postId } = await params
    const post = await getPostById(postId)

    if (!post) {
        return constructMetadata({
            title: "Post não encontrado",
            description: "A publicação que você procura não está disponível.",
        })
    }

    return constructMetadata({
        title: `Publicação de ${post.author?.username}`,
        description: post.content.slice(0, 160),
    })
}

export default async function PostPage({params}: PostPageResponse) {
    const {postId} = await params
    const post = await getPostById(postId)
    if (!post) return notFound()

    return (
        <main className={s.container}>
            <Sidebar/>
            <BackButton/>
            <div className={s.content}>
                <Banner src={DEFAULT_BANNER} height={420}/>
                <PostCard post={post}/>
                <CommentSection targetId={postId} type="post"/>
            </div>
        </main>
    )
}
