import {inject, injectable} from 'inversify';
import {Controller} from '../../libs/rest/controller.abstract.js';
import {TYPES} from '../../types/di.type.js';
import {ICommentService} from './comment-service.interface.js';
import {IOfferService} from '../offer/offer-service.interface.js';
import {Request, Response} from 'express';
import { Types } from 'mongoose';
import {DocumentExistsMiddleware} from '../../libs/rest/document-exists.middleware.js';
import {toCommentRdo} from './rdo/comment.rdo.js';
import {ValidateObjectIdMiddleware} from '../../libs/rest/validate-object-id.js';
import {CreateCommentBodyDto} from './dto/create-comment-body.dto.js';
import {ValidateBodyMiddleware} from '../../libs/rest/validate-body.middleware.js';
import {requireAuthenticated, requireUser} from '../../libs/rest/auth.js';

@injectable()
export class CommentController extends Controller{
  constructor(
    @inject(TYPES.CommentService) private readonly commentService: ICommentService,
    @inject(TYPES.OfferService) private readonly offerService: IOfferService) {
    super();
    const offerId = new ValidateObjectIdMiddleware('offerId');
    this.addRoute({path: '/:offerId/comments', method: 'get', handler: this.index, middlewares: [
      offerId,
      new DocumentExistsMiddleware((req) => req.params.offerId, (id) => this.offerService.findById(id), 'Offer not found')
    ]});
    this.addRoute({path: '/:offerId/comments', method: 'post', handler: this.create, middlewares: [
      requireAuthenticated,
      offerId,
      new ValidateBodyMiddleware(CreateCommentBodyDto),
      new DocumentExistsMiddleware((req) => req.params.offerId, (id) => this.offerService.findById(id), 'Предложение не найдено'),
    ]});
  }

  private async index(req: Request<{offerId: string}>, res: Response): Promise<void> {
    const {offerId} = req.params;
    const comments = await this.commentService.findByOfferId(offerId);
    this.ok(res, comments.map(toCommentRdo));

  }

  private async create(
    req: Request<{offerId: string}, unknown, CreateCommentBodyDto>, res: Response): Promise<void> {
    const {offerId} = req.params;
    const {text, rating} = req.body;
    const author = requireUser(res);
    const comment = await this.commentService.create({
      text,
      rating,
      author: author._id,
      offer: new Types.ObjectId(offerId)
    });

    this.created(res, toCommentRdo(comment));

  }
}
