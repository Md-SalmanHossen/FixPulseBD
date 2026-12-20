import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '../generated/prisma/enums.js';
import { env } from '../configs/env.config.js';

export interface JwtPayload {
   userId:string;
   role:Role;
}

export function signToken(payload:JwtPayload): string {
  
   return jwt.sign(payload, env.JWT_SECRET,{
      expiresIn:env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
   });

}

export function verifyToken(token:string):JwtPayload{
   return jwt.verify(token,env.JWT_SECRET) as JwtPayload;
}

