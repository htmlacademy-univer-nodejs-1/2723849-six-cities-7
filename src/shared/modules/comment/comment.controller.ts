import {inject, injectable} from 'inversify';
import {Controller} from '../../libs/rest/controller.abstract.js';
import {TYPES} from '../../types/di.type.js';
import {ICommentService} from './comment-service.interface.js';
import {IOfferService} from '../offer/offer-service.interface.js';
import {Request, Response} from 'express';
import { Types } from 'mongoose';
import {HttpError} from '../../libs/rest/http-error.js';
import {toCommentRdo} from './rdo/comment.rdo.js';
import {IUserService} from '../user/user-service.interface.js';
import {ValidateObjectIdMiddleware} from '../../libs/rest/validate-object-id.js';
import {CreateCommentBodyDto} from './dto/create-comment-body.dto.js';
import {ValidateBodyMiddleware} from '../../libs/rest/validate-body.middleware.js';

type CreateCommentBody = {
  text?: unknown;
  rating?: unknown;
  authorId: string;
};

@injectable()
export class CommentController extends Controller{
  constructor(
    @inject(TYPES.CommentService) private readonly commentService: ICommentService,
    @inject(TYPES.OfferService) private readonly offerService: IOfferService,
    @inject(TYPES.UserService) private readonly userService: IUserService) {
    super();
    this.addRoute({path: '/:offerId/comments', method: 'get', handler: this.index, middlewares: [new ValidateObjectIdMiddleware('offerId')]});
    this.addRoute({path: '/:offerId/comments', method: 'post', handler: this.create, middlewares: [
      new ValidateObjectIdMiddleware('offerId'),
      new ValidateBodyMiddleware(CreateCommentBodyDto)
    ]});
  }

  private async index(req: Request<{offerId: string}>, res: Response): Promise<void> {
    const {offerId} = req.params;
    const offer = await this.offerService.findById(offerId);
    if (!offer) {
      throw new HttpError(404, 'Offer not found');
    }
    const comments = await this.commentService.findByOfferId(offerId);
    this.ok(res, comments.map(toCommentRdo));

  }

  private async create(
    req: Request<{offerId: string}, unknown, CreateCommentBody>, res: Response): Promise<void> {
    const {offerId} = req.params;
    const {text, rating, authorId} = req.body;
    if (typeof text !== 'string' || text.length < 5 || text.length > 1024) {
      throw new HttpError(400, 'Текст должен содержать от 5 до 1024 символов');
    }

    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new HttpError(400, 'Рейтинг должен быть целым числом от 1 до 5');
    }
    if (!await this.offerService.findById(offerId)) {
      throw new HttpError(404, 'Предложение не найдено');
    }

    const author = await this.userService.findById(authorId);
    if (!author) {
      throw new HttpError(404, 'Автор не найден');
    }
    const comment = await this.commentService.create({
      text,
      rating,
      author: author._id,
      offer: new Types.ObjectId(offerId)
    });

    this.created(res, toCommentRdo(comment));

  }
}
