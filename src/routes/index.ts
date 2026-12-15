import {Router} from 'express';
import authRoutes from '../modules/auth/auth.routes.js'
import app from '../app.js';

const router = Router();



router.get('/health',(_req,res)=>{
   res.json({
      success:true,
      message:'Api is running',
      timestamp: new Date().toISOString()
   });
});

app.use("/auth",authRoutes);

export default router;