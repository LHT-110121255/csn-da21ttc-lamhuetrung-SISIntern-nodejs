import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../../config/env';
import { ApiError } from '../../utils/apiError';
import { AuthPayload } from '../../middlewares/auth';
import { authRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schema';

const DEMO_EMAILS: Record<Role, string> = {
  ADMIN: 'admin@tvu.edu.vn',
  LECTURER: 'gv.nguyen@tvu.edu.vn',
  COMPANY: 'hr.fpt@company.vn',
  STUDENT: 'sv.110121255@st.tvu.edu.vn',
};

function signTokens(payload: AuthPayload) {
  const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
  return { accessToken, refreshToken };
}

function sanitizeUser<T extends { passwordHash?: string }>(user: T) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export const authService = {
  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const tokens = signTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const permissions = await authRepository.findPermissionsByRole(user.role);

    return {
      user: { ...sanitizeUser(user), permissions },
      ...tokens,
    };
  },

  async register(input: RegisterInput) {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw ApiError.conflict('Email already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await authRepository.createUser({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone,
      role: input.role,
      ...(input.role === Role.STUDENT
        ? {
            studentProfile: {
              create: {
                studentCode: input.studentCode || `SV${Date.now().toString().slice(-6)}`,
                className: input.className || 'DA21TTC',
                major: input.major || 'Công nghệ thông tin',
              },
            },
          }
        : {}),
    });

    const tokens = signTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const permissions = await authRepository.findPermissionsByRole(user.role);

    return {
      user: { ...sanitizeUser(user), permissions },
      ...tokens,
    };
  },

  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.jwtRefreshSecret) as AuthPayload;
      const user = await authRepository.findById(payload.userId);
      if (!user || !user.isActive) {
        throw ApiError.unauthorized('User account is inactive');
      }

      const tokens = signTokens({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return {
        user: sanitizeUser(user),
        ...tokens,
      };
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }
  },

  async demoLogin(role: Role) {
    const demoEmail = DEMO_EMAILS[role];
    const user =
      (await authRepository.findByEmail(demoEmail)) ||
      (await authRepository.findFirstByRole(role));

    if (!user || !user.isActive) {
      throw ApiError.notFound(`No active demo account found for role ${role}`);
    }

    const tokens = signTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const permissions = await authRepository.findPermissionsByRole(user.role);

    return {
      user: { ...sanitizeUser(user), permissions },
      ...tokens,
    };
  },

  async getMe(userId: string) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    const permissions = await authRepository.findPermissionsByRole(user.role);
    return { ...sanitizeUser(user), permissions };
  },
};
