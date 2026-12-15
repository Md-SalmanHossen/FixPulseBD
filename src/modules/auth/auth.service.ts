import bcrypt from "bcrypt";
import { prisma } from "../../configs/prisma.client.js";
import { AppError } from "../../utils/AppError.utils.js";
import { env } from "../../configs/env.config.js";
import { signToken } from "../../utils/jwt.utils.js";

import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from "./auth.validation.js";

export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  address: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function register(input: RegisterInput) {
  const exists = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (exists) throw new AppError(409, "Email is already registered.");

  const passwordHash = await bcrypt.hash(
    input.password,
    env.BCRYPT_SALT_ROUNDS,
  );

  // Public registration ALWAYS creates a CUSTOMER. Other roles are created by an admin.
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      passwordHash,
      role: "CUSTOMER",
    },
    select: safeUserSelect,
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { user, token };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  const valid = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : false;
  if (!user || !valid) throw new AppError(401, "Invalid email or password.");
  if (!user.isActive)
    throw new AppError(403, "Your account is deactivated. Contact support.");

  const token = signToken({
    userId: user.id,
    role: user.role,
  });
  const { passwordHash: _hidden, ...safeUser } = user;
  return {
    user: safeUser,
    token,
  };
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });
  if (!user) throw new AppError(404, "User not found.");
  return user;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  return prisma.user.update({
    where: {
      id: userId,
    },
    data: input,
    select: safeUserSelect,
  });
}

export async function changePassword(userId: string,input: ChangePasswordInput) {
   
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, "User not found.");

  const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!valid) throw new AppError(400, "Current password is incorrect.");

  const passwordHash = await bcrypt.hash(
    input.newPassword,
    env.BCRYPT_SALT_ROUNDS,
  );

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}
