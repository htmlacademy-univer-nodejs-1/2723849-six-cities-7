import {plainToInstance} from 'class-transformer';
import type {ClassConstructor} from 'class-transformer';
import {validate} from 'class-validator';
import type {RequestHandler} from 'express';
import {HttpError} from './http-error.js';
import type {IMiddleware} from './middleware.interface.js';

export class ValidateBodyMiddleware<T extends object> implements IMiddleware {
  constructor(private readonly dtoClass: ClassConstructor<T>) {}

  public execute: RequestHandler = async (req, _res, next) => {
    const body: unknown = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      next(new HttpError(400, 'Ожидается JSON-объект'));
      return;
    }

    const dto = plainToInstance(this.dtoClass, body);
    const errors = await validate(dto, {whitelist: true});
    if (errors.length > 0) {
      next(new HttpError(400, 'Некорректные данные запроса'));
      return;
    }

    req.body = dto;
    next();
  };
}
