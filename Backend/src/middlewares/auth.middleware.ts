import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.utils.js";
import { verifyToken } from "../utils/jwt.utils.js";
import { prisma } from "../configs/prisma.client.js";


export async function authentication(req:Request,_res:Response,next:NextFunction){
   
   try {
      const header=req.headers.authorization;
   if(!header?.startsWith("Bearer ")){
      throw new AppError(401,"Authentication required. Send 'Authorization: Bearer <token>'.");
   }

   const token=header.slice(7);
   const payload=verifyToken(token);

   const user= await prisma.user.findUnique({
      where:{id: payload.userId},
      select:{
         id:true,
         role:true,
         isActive:true
      }
   });

   if(!user || !user.isActive){
      throw new AppError(401,"User not found or account not deactivate");
   }

   req.user={
      id:user.id,
      role:user.role
   };

   next();

   } catch (error) {
      next(error);
   }
}