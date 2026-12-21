import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.utils.js";
import * as categoryService from "./category.service.js";

export async function listCategories(_req: Request, res: Response) {
  const categories = await categoryService.listCategories();
  sendResponse(res, { message: "Categories fetched", data: categories });
}

export async function createCategory(_req: Request, res: Response) {
  const category = await categoryService.createCategory(res.locals.body);
  sendResponse(res, { statusCode: 201, message: "Category created", data: category });
}