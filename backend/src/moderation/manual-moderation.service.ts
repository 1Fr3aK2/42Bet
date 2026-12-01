import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ResolveReportDto } from './dto/resolve-report.dto';
import { ReviewContentDto } from './dto/review-content.dto';

@Injectable()
export class ManualModerationService {

  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // --- 1. Retrieve content requiring manual moderation ---

  // Each report is returned together with the content it points to (and the
  // usernames involved), so moderators can review it without extra requests.
  // `target` is null when the content no longer exists (its author deleted it).
  async findAllReports(status?: string) {

    // 1. Retrieve reports.
    const reports = await this.prisma.report.findMany({   // Retrieve reports, optionally filtering by status, newest first.
      where: status ? { status } : undefined,
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 2. Separate the IDs of reported posts and comments.
    const postIds = reports                         // Filter reports by target type and extract their target IDs.
      .filter((r) => r.targetType === 'post')       // Selects elements from an array based on a condition.
      .map((r) => r.targetId);                      // Transforms each element of an array.
    const commentIds = reports
      .filter((r) => r.targetType === 'comment')
      .map((r) => r.targetId);

    // 3. Retrieve the reported content (all reported posts and comments in two concurrent queries).
    const [posts, comments] = await Promise.all([   // Array destructuring: Assigns each result to its corresponding variable. // Promise.all(): Waits for all promises to resolve successfully.
      this.prisma.post.findMany({
        where: { id: { in: postIds } },             // in: Matches records whose field value is present in the given array.
        select: {                                   // select: Specifies which fields to retrieve from the database.
          id: true,
          title: true,
          content: true,
          status: true,
          authorId: true,
          createdAt: true,
        },
      }),
      this.prisma.comment.findMany({
        where: { id: { in: commentIds } },
        select: {
          id: true,
          content: true,
          status: true,
          authorId: true,
          postId: true,
          createdAt: true,
        },
      }),
    ]);

    // 4. Identify and retrieve the users involved. (Collect the unique IDs of all users involved in the reports.)
    const userIds = new Set<number>();                  // Set: A collection of unique values.
    for (const r of reports) {                          // for...of: Iterates over the values of an iterable.
      userIds.add(r.reporterId);                        // add(): Adds a value to the Set if it is not already present.
      if (r.moderatorId) userIds.add(r.moderatorId);
    }
    for (const p of posts) userIds.add(p.authorId);
    for (const c of comments) userIds.add(c.authorId);

    const users = await this.prisma.user.findMany({     // Retrieve all relevant usernames in a single database query.
      where: { id: { in: Array.from(userIds) } },       // Array.from(): Creates an array from an iterable.
      select: { id: true, username: true },
    });

    // 5. Organize data for efficient lookup. (Build lookup maps for efficient access to users, posts and comments by ID.)
    const usernames = new Map(users.map((u) => [u.id, u.username] as const));     // Map: A collection of key-value pairs, allowing efficient lookup by key.
    const postsById = new Map(posts.map((p) => [p.id, p] as const));              // map(): Transforms each object into a key-value pair.
    const commentsById = new Map(comments.map((c) => [c.id, c] as const));        // as const: Infers a readonly tuple instead of a regular array.

    // 6. Build the final response. (Transform each report into an enriched object using the lookup maps.)
    return reports.map((r) => {
      const target =                                                      // Retrieve the reported post or comment by its ID.
        r.targetType === 'post'
          ? postsById.get(r.targetId)                                     // Map.get(): Returns undefined if the key does not exist.
          : commentsById.get(r.targetId);

      return {
        ...r,                                                             // Object spread (...): Copies properties into a new object.
        reporterUsername: usernames.get(r.reporterId) ?? null,            // Nullish coalescing (??): Uses the fallback if the value is null or undefined.
        moderatorUsername: r.moderatorId                                  // Retrieve the moderator's username if a moderator is associated.
          ? (usernames.get(r.moderatorId) ?? null)
          : null,
        target: target                                                    // Enrich the reported content with its author's username.
          ? {
              ...target,
              authorUsername: usernames.get(target.authorId) ?? null,
            }
          : null,                                                         // Return null if the reported content no longer exists.
      };
    });
  }

  // Posts and comments the automatic moderation flagged for human review.
  // Each item also carries the author's username (and, for comments, the title
  // of the post they belong to) so the moderation screen can show context.
  async findPendingContent() {

    // 1. Retrieve pending posts and comments.
    // Promise.all() runs both independent queries concurrently and waits for both to resolve
    const [posts, comments] = await Promise.all([   // Array destructuring: creates two variables from the two results
      this.prisma.post.findMany({
        where: {
          status: 'pending',
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.comment.findMany({
        where: {
          status: 'pending',
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    // 2. Collect unique author IDs and parent post IDs.
    // Spread (...): Combines arrays or expands a Set into an array.
    // Set: Removes duplicate IDs.
    const userIds = [
      ...new Set([
        ...posts.map((p) => p.authorId),
        ...comments.map((c) => c.authorId),
      ]),
    ];
    const parentPostIds = [...new Set(comments.map((c) => c.postId))];

    // 3. Retrieve author usernames and parent post titles.
    const [users, parentPosts] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, username: true },
      }),
      this.prisma.post.findMany({
        where: { id: { in: parentPostIds } },
        select: { id: true, title: true },
      }),
    ]);

    // 4. Organize usernames and post titles for efficient lookup by ID.
    const usernames = new Map(users.map((u) => [u.id, u.username] as const));
    const titles = new Map(parentPosts.map((p) => [p.id, p.title] as const));

    // 5. Build the enriched response.
    // Parentheses around an object literal allow an implicit return from an arrow function.
    return {      // Returns both arrays grouped in a JavaScript object
      posts: posts.map((p) => ({                              // Enrich each post with its author's username.
        ...p,
        authorUsername: usernames.get(p.authorId) ?? null,
      })),
      comments: comments.map((c) => ({                        // Enrich each comment with its author's username and parent post title.
        ...c,
        authorUsername: usernames.get(c.authorId) ?? null,
        postTitle: titles.get(c.postId) ?? null,
      })),
    };
  }

  // --- 2. Apply manual moderation decisions ---

  async resolveReport(                          // manual moderation action
	reportId: number,
	resolveReportDto: ResolveReportDto,
	moderatorId: number,
  ) {
	const report = await this.prisma.report.findUnique({
	  where: { id: reportId },
	});

	if (!report) {
	  throw new NotFoundException(
		`Report with id ${reportId} not found`,
	  );
	}

	if (report.status !== 'pending') {
	  throw new BadRequestException(
		`Report with id ${reportId} has already been resolved`,
	  );
	}

	if (report.targetType === 'post') {
	  const post = await this.prisma.post.findUnique({
		where: { id: report.targetId },
	  });

	  // The author may have deleted the post after it was reported. The
	  // report can still be closed; there is just nothing left to remove.
	  if (post && resolveReportDto.action === 'remove') {     // Soft moderation instead of a hard delete - the record stays in the DB
		await this.prisma.post.update({
		  where: { id: report.targetId },
		  data: { status: 'removed' },
		});
	  }
	}

	if (report.targetType === 'comment') {
	  const comment = await this.prisma.comment.findUnique({
		where: { id: report.targetId },
	  });

	  // Same as above: the comment may already have been deleted.
	  if (comment && resolveReportDto.action === 'remove') {
		await this.prisma.comment.update({
		  where: { id: report.targetId },
		  data: { status: 'removed' },
		});
	  }
	}

	const updatedReport = await this.prisma.report.update({
	  where: { id: reportId },
	  data: {
		status: 'resolved',
		resolution: resolveReportDto.action,
		moderatorId: moderatorId,
		moderatorNote: resolveReportDto.note,
		reviewedAt: new Date(),
	  },
	});

	await this.prisma.moderationLog.create({
	  data: {
		reportId,
		targetType: report.targetType,
		targetId: report.targetId,
		action: resolveReportDto.action,
		reason: resolveReportDto.note,
		moderatorId: moderatorId,
	  },
	});

	return updatedReport;
  }

  async reviewPendingPost(
    postId: number,
    reviewContentDto: ReviewContentDto,
    moderatorId: number,
  ) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException(
        `Post with id ${postId} not found`,
      );
    }

    if (post.status !== 'pending') {
      throw new BadRequestException(
        `Post with id ${postId} is not pending review`,
      );
    }

    const newStatus =
      reviewContentDto.action === 'approve'
        ? 'visible'
        : 'removed';

    const updatedPost = await this.prisma.post.update({
      where: { id: postId },
      data: {
        status: newStatus,
      },
    });

    await this.prisma.moderationLog.create({
      data: {
        reportId: null,
        targetType: 'post',
        targetId: postId,
        action: reviewContentDto.action,
        reason: reviewContentDto.note,
        moderatorId,
      },
    });

    return updatedPost;
  }

  async reviewPendingComment(
    commentId: number,
    reviewContentDto: ReviewContentDto,
    moderatorId: number,
  ) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundException(
        `Comment with id ${commentId} not found`,
      );
    }

    if (comment.status !== 'pending') {
      throw new BadRequestException(
        `Comment with id ${commentId} is not pending review`,
      );
    }

    const newStatus =
      reviewContentDto.action === 'approve'
        ? 'visible'
        : 'removed';

    const updatedComment = await this.prisma.comment.update({
      where: { id: commentId },
      data: {
        status: newStatus,
      },
    });

    await this.prisma.moderationLog.create({
      data: {
        reportId: null,
        targetType: 'comment',
        targetId: commentId,
        action: reviewContentDto.action,
        reason: reviewContentDto.note,
        moderatorId,
      },
    });

    return updatedComment;
  }

  // --- 3. Retrieve manual moderation history ---

  // Every entry also carries the usernames involved and the content it was
  // about, so the "Moderation Logs" tab can show it without extra requests.
  // `target` is null when the content no longer exists (its author deleted it).
  async findAllModerationLogs() {

    // 1. Retrieve all moderation logs, newest first.
    const logs = await this.prisma.moderationLog.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 2. Separate the IDs of posts, comments and reports associated with the logs.
    const postIds = logs
      .filter((l) => l.targetType === 'post')
      .map((l) => l.targetId);
    const commentIds = logs
      .filter((l) => l.targetType === 'comment')
      .map((l) => l.targetId);
    const reportIds = logs
      .filter((l) => l.reportId !== null)   // Exclude logs with no associated report.
      .map((l) => l.reportId as number);    // Type assertion: Treat the remaining report IDs as numbers (the original type is number | null, but null values have already been filtered out).

    // 3. Retrieve the associated posts, comments and reports in three concurrent queries.
    const [posts, comments, reports] = await Promise.all([
      this.prisma.post.findMany({
        where: { id: { in: postIds } },
        select: {
          id: true,
          title: true,
          content: true,
          status: true,
          authorId: true,
        },
      }),
      this.prisma.comment.findMany({
        where: { id: { in: commentIds } },
        select: {
          id: true,
          content: true,
          status: true,
          authorId: true,
        },
      }),
      this.prisma.report.findMany({
        where: { id: { in: reportIds } },
        select: { id: true, reporterId: true },
      }),
    ]);

    // 4. Identify and retrieve all users involved in the moderation logs.
    const userIds = new Set<number>();
    for (const l of logs) {
      if (l.moderatorId) userIds.add(l.moderatorId);        // The moderator may have been deleted.
    }
    for (const p of posts) userIds.add(p.authorId);
    for (const c of comments) userIds.add(c.authorId);
    for (const r of reports) userIds.add(r.reporterId);

    const users = await this.prisma.user.findMany({         // Retrieve all relevant usernames in a single database query.
      where: { id: { in: Array.from(userIds) } },
      select: { id: true, username: true },
    });

    // 5. Organize data for efficient lookup.
    const usernames = new Map(users.map((u) => [u.id, u.username] as const));
    const postsById = new Map(posts.map((p) => [p.id, p] as const));
    const commentsById = new Map(comments.map((c) => [c.id, c] as const));
    const reportersByReportId = new Map(                    // Map each report ID to its reporter's user ID (later used to retrieve the reporter's username with Map.get()).
      reports.map((r) => [r.id, r.reporterId] as const),
    );

    // 6. Build the final enriched response.
    return logs.map((l) => {

      const target =                        // Retrieve the moderated content by its ID.
        l.targetType === 'post'
          ? postsById.get(l.targetId)
          : commentsById.get(l.targetId);

      const reporterId =                    // Retrieve the reporter's user ID using the report ID.
        l.reportId !== null ? reportersByReportId.get(l.reportId) : undefined;

      return {
        ...l,
        moderatorUsername: l.moderatorId              // null moderatorId: the moderator's account has been deleted.
          ? (usernames.get(l.moderatorId) ?? null)
          : null,
        reporterUsername:
          reporterId !== undefined ? (usernames.get(reporterId) ?? null) : null,    // Retrieve the reporter's username using the reporter ID.
        target: target
          ? {
              ...target,
              authorUsername: usernames.get(target.authorId) ?? null,
            }
          : null,
      };
    });
  }
}
