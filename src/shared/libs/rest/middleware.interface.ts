import {ParamsDictionary} from 'express-serve-static-core';
import {RequestHandler} from 'express';

export interface IMiddleware<P extends ParamsDictionary = ParamsDictionary> {
  execute: RequestHandler<P>;
}
