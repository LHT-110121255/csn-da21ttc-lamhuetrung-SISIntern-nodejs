import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { ApiError } from '../../utils/apiError';
import { usersRepository } from './users.repository';

export const usersService = {
  async list(params: {
    search?: string;
    role?: Role;
    isActive?: boolean;
    page: number;
    limit: number;
  }) {
    const { items, total } = await usersRepository.findMany(params);
    return {
      items,
      meta: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  },

  async create(body: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    role: Role;
    isActive: boolean;
  }) {
    const existing = await usersRepository.findByEmail(body.email);
    if (existing) {
      throw ApiError.conflict('Email already registered');
    }
    const passwordHash = await bcrypt.hash(body.password, 10);
    return usersRepository.create({
      email: body.email,
      passwordHash,
      fullName: body.fullName,
      phone: body.phone,
      role: body.role,
      isActive: body.isActive,
    });
  },

  async update(
    id: string,
    body: {
      fullName?: string;
      phone?: string | null;
      role?: Role;
      isActive?: boolean;
    }
  ) {
    const existing = await usersRepository.findById(id);
    if (!existing) throw ApiError.notFound('User not found');
    return usersRepository.update(id, body);
  },

  async resetPassword(id: string, password: string) {
    const existing = await usersRepository.findById(id);
    if (!existing) throw ApiError.notFound('User not found');
    const passwordHash = await bcrypt.hash(password, 10);
    return usersRepository.update(id, { passwordHash });
  },

  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw ApiError.badRequest('Cannot delete your own account');
    }
    const existing = await usersRepository.findById(id);
    if (!existing) throw ApiError.notFound('User not found');
    return usersRepository.delete(id);
  },
};
