import type {ParamsDictionary} from 'express-serve-static-core';
import type {RequestHandler} from 'express';

export interface IMiddleware<P extends ParamsDictionary = ParamsDictionary> {
  execute: RequestHandler<P>;
}
