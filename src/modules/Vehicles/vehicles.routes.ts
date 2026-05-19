import express from 'express';
const router = express.Router();
import { VehicleControllers } from './vehicles.controller';
import auth from '../../middleware/auth';


router.post("/", auth('admin'), VehicleControllers.createVehicle);

router.get("/", VehicleControllers.getVehicle);

router.get("/:vehicleId" , VehicleControllers.getSingleVehicle);

router.put("/:vehicleId", auth('admin'), VehicleControllers.updateVehicle);

router.delete("/:vehicleId", auth('admin'), VehicleControllers.deleteVehicle);

export const vehicleRoutes = router;