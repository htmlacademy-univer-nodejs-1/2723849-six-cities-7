import type {CommentDocument} from '../comment.model.js';
import type {UserDocument} from '../../user/user.model.js';
import {toUserRdo} from '../../user/rdo/user.rdo.js';

export function toCommentRdo(comment: CommentDocument) {
  const author = comment.author as unknown as UserDocument;

  return {
    id: comment._id.toString(),
    text: comment.text,
    rating: comment.rating,
    createdAt: comment.createdAt.toISOString(),
    author: toUserRdo(author)
  };
}
