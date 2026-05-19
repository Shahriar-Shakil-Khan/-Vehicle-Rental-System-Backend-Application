import express from 'express';
const router = express.Router();
import { bookingControllers } from './bookings.controller';
import auth from '../../middleware/auth';

//auto-return কে /:bookingId এর আগে রাখতে হবে
// না হলে Express "auto-return" কে bookingId মনে করবে 

router.post("/auto-return", auth("admin"), bookingControllers.autoReturnBookings);

router.post("/", auth("admin", "customer"), bookingControllers.createBooking);

router.get("/", auth("admin", "customer"), bookingControllers.getBookings);

router.get("/:bookingId", auth("admin", "customer"), bookingControllers.getSingleBooking);

router.put("/:bookingId", auth("admin", "customer"), bookingControllers.updateBooking);


export const bookingRoutes = router;

