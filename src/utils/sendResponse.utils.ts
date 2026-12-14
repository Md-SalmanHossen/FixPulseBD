import type {Response} from "express";

export interface PaginationMeta{
   page:number;
   limit:number;
   total:number;
   totalPage:number;
}

interface SuccessPayload<T>{
   statusCode?:number;
   message:string;
   data:T;
   meta?:PaginationMeta
}

export function sendResponse<T>(res:Response,payload:SuccessPayload<T>):void{
   const {statusCode=200,message,data,meta} = payload;
   res.status(statusCode).json({
      success:true,
      message,
      data,
      ...(meta ? {meta} : {})
   });
}