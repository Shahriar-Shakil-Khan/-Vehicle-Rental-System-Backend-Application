import express from 'express';
import { usersControllers } from './users.controller';
const router = express.Router();
import auth from '../../middleware/auth';



router.get("/", auth("admin"), usersControllers.getUser);

router.put("/:userId", auth("admin", "customer"), usersControllers.userUpdate);

router.delete("/:userId", auth("admin"), usersControllers.userDelete);

export const usersRoutes = router;