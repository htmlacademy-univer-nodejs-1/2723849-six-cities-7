import type {RequestHandler} from 'express';
import {Types} from 'mongoose';
import {HttpError} from './http-error.js';
import type {IMiddleware} from './middleware.interface.js';

export class ValidateObjectIdMiddleware implements IMiddleware {
  constructor(
    private readonly field: string,
    private readonly source: 'params' | 'body' = 'params'
  ) {}

  public execute: RequestHandler = (req, _res, next) => {
    const value: unknown = req[this.source]?.[this.field];
    if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) {
      next(new HttpError(400, `Некорректный идентификатор ${this.field}`));
      return;
    }
    next();
  };
}
