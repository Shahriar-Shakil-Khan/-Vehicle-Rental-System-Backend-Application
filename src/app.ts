import express, {  Request, Response } from "express";
import initDB from "./config/db";
import { vehicleRoutes } from "./modules/Vehicles/vehicles.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { usersRoutes } from "./modules/users/users.routes";
import { bookingRoutes } from "./modules/Bookings/bookings.routes";
import logger from "./middleware/logger";

const app = express();
app.use(express.json());
app.use(logger);

initDB().catch((err) => {
  console.error("DB init failed:", err);
  process.exit(1);
});

app.get("/", (req: Request, res: Response) => {
  res.send("<h1> ==>>  Vehicle Rental System Backend Application  <<== </h1>");
});

// ------------------ Auth crud-----------------------------//
app.use("/api/v1/auth", authRoutes);

// -------------------Vehicles crud--------------------------//
app.use("/api/v1/vehicles", vehicleRoutes);

// ------------------ Users crud-----------------------------//
app.use("/api/v1/users", usersRoutes);

// ------------------ Bookings crud-----------------------------//
app.use("/api/v1/bookings",bookingRoutes);



// ================= 404 =================
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
  });
});

export default app;