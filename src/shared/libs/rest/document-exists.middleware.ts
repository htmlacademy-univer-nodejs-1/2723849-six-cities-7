import type {Request, RequestHandler, Response} from 'express';
import {HttpError} from './http-error.js';
import type {IMiddleware} from './middleware.interface.js';

export class DocumentExistsMiddleware<T> implements IMiddleware {
  constructor(
    private readonly selectId: (req: Request) => unknown,
    private readonly findDocument: (id: string, res: Response) => Promise<T | null>,
    private readonly message: string,
    private readonly onFound?: (res: Response, document: T) => void
  ) {}

  public execute: RequestHandler = async (req, res, next) => {
    const id = this.selectId(req);
    if (typeof id !== 'string') {
      next(new HttpError(400, 'Некорректный идентификатор'));
      return;
    }

    const document = await this.findDocument(id, res);
    if (document === null) {
      next(new HttpError(404, this.message));
      return;
    }

    this.onFound?.(res, document);
    next();
  };
}
