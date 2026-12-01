import { useState, useEffect, useCallback } from 'react';
import { getPost, getComments, createComment, deletePost, deleteComment } from '../../api/forum';
import ReportModal from './ReportModal';
import { forum } from '../forumStyles';

export default function PostDetail({ token, currentUser, postId, onBack, onClose }) {
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);
  const [reportTarget, setReportTarget] = useState(null); // { type, id }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [postData, commentsData] = await Promise.all([
        getPost(token, postId),
        getComments(token, postId),
      ]);
      setPost(postData);
      setComments(commentsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, postId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      const newComment = await createComment(token, postId, commentText);
      setComments((c) => [...c, newComment]);
      setCommentText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setPosting(false);
    }
  }

  async function handleDeletePost() {
    if (!confirm('Delete this post?')) return;
    try {
      await deletePost(token, postId);
      onBack();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteComment(id) {
    if (!confirm('Delete this comment?')) return;
    try {
      await deleteComment(token, id);
      setComments((c) => c.filter((cm) => cm.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className={forum.page}>
      <button className={forum.close} onClick={onClose}>×</button>

      <div className={forum.container}>
        <button className="mb-5 cursor-pointer border-0 bg-transparent p-0 text-[14px] text-silver hover:text-soft" onClick={onBack}>‹ Back to forum</button>

        {loading && <div className={forum.empty}>Loading...</div>}
        {error && <div className={forum.error}>{error}</div>}

        {post && (
          <>
            <div>
              <h1 className="mb-3 text-[24px]">{post.title}</h1>
              <p className="whitespace-pre-wrap leading-[1.6] text-fog">{post.content}</p>
              <div className="mb-8 mt-4 flex gap-4 border-b border-rim pb-5">
                <button className={forum.linkBtn} onClick={() => setReportTarget({ type: 'post', id: post.id })}>
                  Report
                </button>
                {post.authorId === currentUser?.id && (
                  <button className={forum.linkBtnDanger} onClick={handleDeletePost}>
                    Delete
                  </button>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-[16px]">Comments ({comments.length})</h3>

              {comments.map((c) => (
                <div key={c.id} className="border-b border-rim py-3">
                  <p className="mb-1.5 text-fog">{c.content}</p>
                  <div className="flex gap-3.5">
                    <button className={forum.linkBtn} onClick={() => setReportTarget({ type: 'comment', id: c.id })}>
                      Report
                    </button>
                    {c.authorId === currentUser?.id && (
                      <button className={forum.linkBtnDanger} onClick={() => handleDeleteComment(c.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <form className="mt-5 flex gap-2.5" onSubmit={handleAddComment}>
                <input
                  className="flex-1 rounded-md border border-stroke bg-surface px-3 py-2.5 text-[14px] text-soft focus:border-gold focus:outline-none"
                  type="text"
                  placeholder="Write a comment..."
                  aria-label="Write a comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={1000}
                />
                <button className="cursor-pointer rounded-md border-0 bg-gold px-[18px] font-semibold text-night" type="submit" disabled={posting}>{posting ? '...' : 'Send'}</button>
              </form>
            </div>
          </>
        )}
      </div>

      {reportTarget && (
        <ReportModal
          token={token}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}