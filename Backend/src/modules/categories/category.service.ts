import { prisma } from "../../configs/prisma.client.js";
import { AppError } from "../../utils/AppError.utils.js";
import type { CreateCategoryInput } from "./category.validation.js";

export async function listCategories() {
  return prisma.deviceCategory.findMany({ orderBy: { name: "asc" } });
}

export async function createCategory(input: CreateCategoryInput) {
  const exists = await prisma.deviceCategory.findUnique({ where: { name: input.name } });
  if (exists) throw new AppError(409, "Category already exists.");
  return prisma.deviceCategory.create({ data: input });
}