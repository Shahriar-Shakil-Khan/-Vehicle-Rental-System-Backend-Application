import { Request, Response } from "express";
import { vehicleServices } from "./vehicles.service";


const createVehicle = async (req: Request, res: Response) => {

  const {vehicle_name, type, registration_number, daily_rent_price, availability_status} = req.body;

  try {

    const result = await vehicleServices.createVehicle(vehicle_name, type, registration_number, daily_rent_price, availability_status);
    return res.status(201).json({
      success: true,
      message: "Vehicle details created successfully",
      data: result.rows[0],
    });

  } catch (err: any) {

    return res.status(

      err.message === "Registration number already exists"
        ? 409

        : err.message === "Invalid vehicle data"
        ? 400

        : 500

    ).json({
      success: false,
      message: err.message,
    });
  }
};


const getVehicle = async (req: Request, res: Response) => {

  try {

    const result = await vehicleServices.getVehicle();

    return res.status(200).json({
      success: true,
      message: "All vehicles retrieved successfully",
      data: result.rows,
    });

  } catch (err: any) {

    return res.status(

      err.message === "No vehicles found"
        ? 404

        : 500

    ).json({
      success: false,
      message: err.message,
    });
  }
};


const getSingleVehicle = async (req: Request, res: Response) => {

  try {

    const result = await vehicleServices.getSingleVehicle(req.params.vehicleId as string);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle retrieved successfully",
      data: result.rows[0],
    });

  } catch (err: any) {

    return res.status(

      err.message === "Vehicle not found"
        ? 404

        : err.message === "Invalid vehicle id"
        ? 400

        : 500

    ).json({
      success: false,
      message: err.message,
    });
  }
};


const updateVehicle = async (req: Request, res: Response) => {

  const {vehicle_name, type, registration_number, daily_rent_price, availability_status} = req.body;
  try {
    const result = await vehicleServices.updateVehicle(vehicle_name,type, registration_number, daily_rent_price, availability_status, req.params.vehicleId as string);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      data: result.rows[0],
    });

  } catch (err: any) {

    return res.status(

      err.message === "Vehicle not found"
        ? 404

        : err.message === "Registration number already exists"
        ? 409

        : err.message === "Invalid vehicle data"
        ? 400

        : err.message === "Invalid vehicle id"
        ? 400

        : 500

    ).json({
      success: false,
      message: err.message,
    });
  }
};

const deleteVehicle = async ( req: Request,res: Response ) => {
  try {
    const result =await vehicleServices.deleteVehicle(req.params.vehicleId as string);
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully",
      data: null,
    });

  }catch (err: any) {
    return res.status(
      err.message ===
      "Vehicle cannot be deleted because of active bookings"
        ? 400

        : err.message === "Vehicle not found"
        ? 404

        : err.message === "Invalid vehicle id"
        ? 400

        : 500

    ).json({
      success: false,
      message: err.message,
    });
  }
};

export const VehicleControllers = {
  createVehicle,
  getVehicle,
  getSingleVehicle,
  updateVehicle,
  deleteVehicle,
};