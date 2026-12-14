import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { User, IUser } from '../../models';
import { JwtPayload, UserRole } from '../../types';
import { AuditLog } from '../../models';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  generateTokens(user: IUser): TokenPair {
    const payload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, config.jwt.accessSecret, {
      expiresIn: config.jwt.accessExpiresIn,
    } as jwt.SignOptions);

    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn,
    } as jwt.SignOptions);

    return { accessToken, refreshToken };
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: UserRole;
  }): Promise<{ user: IUser; tokens: TokenPair }> {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw new Error('Email already registered');
    }

    if (data.role === 'admin') {
      throw new Error('Cannot self-register as admin');
    }

    const user = await User.create({
      email: data.email.toLowerCase(),
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      isEmailVerified: config.env === 'development',
    });

    await AuditLog.create({
      actor: user._id,
      action: 'USER_REGISTERED',
      resource: 'User',
      resourceId: user._id.toString(),
    });

    const tokens = this.generateTokens(user);
    return { user, tokens };
  }

  async login(email: string, password: string): Promise<{ user: IUser; tokens: TokenPair }> {
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new Error('Invalid email or password');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    user.lastLogin = new Date();
    await user.save();

    await AuditLog.create({
      actor: user._id,
      action: 'USER_LOGIN',
      resource: 'User',
      resourceId: user._id.toString(),
    });

    const tokens = this.generateTokens(user);
    // Remove password from response
    user.password = undefined as any;
    return { user, tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = jwt.verify(refreshToken, config.jwt.refreshSecret) as JwtPayload;
      const user = await User.findById(payload.userId);
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }
      return this.generateTokens(user);
    } catch {
      throw new Error('Invalid refresh token');
    }
  }

  async getMe(userId: string): Promise<IUser | null> {
    return User.findById(userId);
  }
}

export const authService = new AuthService();
