import {createHash, randomUUID} from 'node:crypto';
import {inject, injectable} from 'inversify';
import {errors, jwtVerify, SignJWT} from 'jose';
import {Types} from 'mongoose';
import type {Model} from 'mongoose';
import type {AppConfig} from '../../config/config.js';
import {TYPES} from '../../types/di.type.js';
import type {UserDocument} from '../user/user.model.js';
import type {IUserService} from '../user/user-service.interface.js';
import type {SessionEntity} from './session.model.js';

@injectable()
export class JwtAuthService {
  constructor(
    @inject(TYPES.SessionModel) private readonly sessions: Model<SessionEntity>,
    @inject(TYPES.UserService) private readonly users: IUserService,
    @inject(TYPES.Config) private readonly config: AppConfig
  ) {}

  async createToken(user: UserDocument): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + this.config.get('authTokenTtl');

    const token = await new SignJWT({})
      .setProtectedHeader({alg: 'HS256'})
      .setSubject(String(user._id))
      .setIssuedAt(now)
      .setExpirationTime(expiresAt)
      .setJti(randomUUID())
      .sign(this.getSecret());

    await this.sessions.create({
      tokenHash: this.hash(token),
      user: user._id,
      expiresAt: new Date(expiresAt * 1000)
    });

    return token;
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

    const session = await this.sessions.exists({
      tokenHash: this.hash(token),
      user: userId,
      expiresAt: {$gt: new Date()}
    }).exec();

    return session ? this.users.findById(userId) : null;
  }

  async revoke(token: string): Promise<void> {
    await this.sessions.deleteOne({tokenHash: this.hash(token)}).exec();
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private getSecret(): Uint8Array {
    return Uint8Array.from(Buffer.from(this.config.get('jwtSecret'), 'hex'));
  }
}
