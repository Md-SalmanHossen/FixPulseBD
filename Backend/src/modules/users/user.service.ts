import bcrypt from "bcrypt";

import { safeUserSelect } from "../auth/auth.service.js";
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from "./user.validation.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { buildMeta, getPagination } from "../../utils/pagination.utils.js";
import { prisma } from "../../configs/prisma.client.js";
import { AppError } from "../../utils/AppError.utils.js";
import { env } from "../../configs/env.config.js";

export async function listUsers(query: ListUsersQuery) {
  const where: Prisma.UserWhereInput = {
    ...(query.role ? { role: query.role } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(query.search
      ? {
          OR: [
            { name: {contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const { skip, take } = getPagination(query.page, query.limit);
  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: safeUserSelect,
      skip,
      take,
      orderBy: {
        createdAt: "desc" 
      } 
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    meta: buildMeta(query.page, query.limit, total) 
  };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: safeUserSelect 
  });

  if (!user) throw new AppError(404, "User not found.");
  return user;
}

export async function createUser(input: CreateUserInput) {
  const exists = await prisma.user.findUnique({
    where: { 
      email: input.email 
    } 
  });
  if (exists) throw new AppError(409, "Email is already registered.");

  const { password, ...rest } = input;
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  return prisma.user.create({
    data: { 
      ...rest, 
      passwordHash 
    },
    select: safeUserSelect 
  });
}

export async function updateUser(id: string, input: UpdateUserInput, actingAdminId: string) {
  await getUserById(id); 

  if (id === actingAdminId && (input.isActive === false || (input.role && input.role !== "ADMIN"))) {
    throw new AppError(400, "You cannot deactivate yourself or remove your own ADMIN role.");
  }

  return prisma.user.update({
    where: { id }, 
    data: input, 
    select: safeUserSelect 
  });
}
