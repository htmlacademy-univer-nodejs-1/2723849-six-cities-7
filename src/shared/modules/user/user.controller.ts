import {inject, injectable} from 'inversify';
import type {Request, Response} from 'express';
import {rm} from 'node:fs/promises';
import {Controller} from '../../libs/rest/controller.abstract.js';
import {currentUser, requireAuthenticated, requireUser} from '../../libs/rest/auth.js';
import {HttpError} from '../../libs/rest/http-error.js';
import {UploadAvatarMiddleware} from '../../libs/rest/upload-avatar.middleware.js';
import {TYPES} from '../../types/di.type.js';
import type {IUserService} from './user-service.interface.js';
import type {UserDocument} from './user.model.js';
import {toUserRdo} from './rdo/user.rdo.js';
import {ValidateBodyMiddleware} from '../../libs/rest/validate-body.middleware.js';
import {CreateUserBody} from './dto/create-user-body.js';
import {LoginUserBodyDto} from './dto/login-user-body.dto.js';
import {JwtAuthService} from '../auth/jwt-auth.service.js';

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(TYPES.UserService) private readonly userService: IUserService,
    @inject(TYPES.AuthService) private readonly authService: JwtAuthService
  ) {
    super();
    this.addRoute({path: '/', method: 'post', handler: this.create, middlewares: [new ValidateBodyMiddleware(CreateUserBody)]});
    this.addRoute({path: '/login', method: 'post', handler: this.login, middlewares: [new ValidateBodyMiddleware(LoginUserBodyDto)]});
    this.addRoute({path: '/login', method: 'get', handler: this.check, middlewares: [requireAuthenticated]});
    this.addRoute({path: '/login', method: 'delete', handler: this.logout, middlewares: [requireAuthenticated]});
    this.addRoute({path: '/avatar', method: 'post', handler: this.uploadAvatar, middlewares: [
      requireAuthenticated,
      new UploadAvatarMiddleware()
    ]});
  }

  private async create(req: Request<object, unknown, CreateUserBody>, res: Response): Promise<void> {
    this.requireAnonymous(res);
    if (await this.userService.findByEmail(req.body.email)) {
      throw new HttpError(409, 'Пользователь с таким email уже существует');
    }
    const {name, email, password, userType, avatar} = req.body;
    const user = await this.userService.create({name, email, password, userType, avatar});
    this.created(res, toUserRdo(user));
  }

  private async login(req: Request<object, unknown, LoginUserBodyDto>, res: Response): Promise<void> {
    this.requireAnonymous(res);
    const user = await this.userService.verifyPassword(req.body.email, req.body.password);
    if (!user) {
      throw new HttpError(401, 'Неверный email или пароль');
    }
    this.ok(res, {token: await this.authService.createToken(user)});
  }

  private async check(_req: Request, res: Response): Promise<void> {
    this.ok(res, toUserRdo(requireUser(res)));
  }

  private async logout(_req: Request, res: Response): Promise<void> {
    await this.authService.revoke(res.locals.token);
    this.noContent(res);
  }

  private async uploadAvatar(req: Request, res: Response): Promise<void> {
    const user = requireUser(res);
    const file = req.file;
    if (!file) {
      throw new HttpError(400, 'Передайте файл в поле avatar');
    }

    const avatar = `/uploads/${file.filename}`;
    let updatedUser: UserDocument | null;
    try {
      updatedUser = await this.userService.updateAvatar(String(user._id), avatar);
      if (!updatedUser) {
        throw new HttpError(404, 'Пользователь не найден');
      }
    } catch (error) {
      await rm(file.path, {force: true}).catch(() => undefined);
      throw error;
    }

    this.ok(res, toUserRdo(updatedUser));
  }

  private requireAnonymous(res: Response): void {
    if (currentUser(res)) {
      throw new HttpError(403, 'Доступно только неавторизованным пользователям');
    }
  }
}
