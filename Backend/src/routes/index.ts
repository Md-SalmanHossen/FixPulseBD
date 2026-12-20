import {Router} from 'express';
import authRoutes from '../modules/auth/auth.routes.js'

const router = Router();

router.get('/health',(_req,res)=>{
   res.json({
      success:true,
      message:'Api is running',
      timestamp: new Date().toISOString()
   });
});

router.use("/auth",authRoutes);

export default router;