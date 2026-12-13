import {inject, injectable} from 'inversify';
import {errors, jwtVerify, SignJWT} from 'jose';
import {Types} from 'mongoose';
import type {AppConfig} from '../../config/config.js';
import {TYPES} from '../../types/di.type.js';
import type {UserDocument} from '../user/user.model.js';
import type {IUserService} from '../user/user-service.interface.js';

@injectable()
export class JwtAuthService {
  constructor(
    @inject(TYPES.UserService) private readonly users: IUserService,
    @inject(TYPES.Config) private readonly config: AppConfig
  ) {}

  async createToken(user: UserDocument): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    return new SignJWT({})
      .setProtectedHeader({alg: 'HS256'})
      .setSubject(String(user._id))
      .setIssuedAt(now)
      .setExpirationTime(now + this.config.get('authTokenTtl'))
      .sign(this.getSecret());
  }

  async authenticate(token: string): Promise<UserDocument | null> {
    let userId: string | undefined;

    try {
      const {payload} = await jwtVerify(token, this.getSecret(), {
        algorithms: ['HS256'],
        requiredClaims: ['sub', 'exp']
      });
      userId = payload.sub;
    } catch (error) {
      if (error instanceof errors.JOSEError) {
        return null;
      }

      throw error;
    }
    if (!userId || !Types.ObjectId.isValid(userId)) {
      return null;
    }
    return this.users.findById(userId);
  }

  private getSecret(): Uint8Array {
    return Uint8Array.from(Buffer.from(this.config.get('jwtSecret'), 'hex'));
  }
}
