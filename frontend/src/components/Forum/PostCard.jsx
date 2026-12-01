import { badge } from '../forumStyles';

export default function PostCard({ post, isOwn, onClick }) {
  const preview = post.content.length > 140 ? `${post.content.slice(0, 140)}...` : post.content;
  const date = new Date(post.createdAt).toLocaleDateString();

  return (
    <div
      className="cursor-pointer rounded-lg border border-rim bg-surface px-[18px] py-4 hover:border-stroke hover:bg-[#131926]"
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[16px]">{post.title}</h3>
        {isOwn && post.status === 'pending' && (
          <span className={badge('pending')}>Under review</span>
        )}
      </div>
      <p className="my-2 text-[14px] text-silver">{preview}</p>
      <div className="text-[12px] text-faint">
        <span>{date}</span>
      </div>
    </div>
  );
}