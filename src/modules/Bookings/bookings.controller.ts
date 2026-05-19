import { Request, Response } from "express";
import { bookingServices } from "./bookings.service";


interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

// বারবার (req as any).user লেখা এড়াতে typed helper
const getUser = (req: Request): AuthUser | null => {
  return (req as Request & { user?: AuthUser }).user ?? null;
};

// নতুন booking create
const createBooking = async (req: Request, res: Response) => {
  try {
    const user = getUser(req);

    // auth ছাড়া booking create করা যাবে না
    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { customer_id, vehicle_id, rent_start_date, rent_end_date } = req.body;

    if (!vehicle_id) {
      return res.status(400).json({
        success: false,
        message: "vehicle_id is required",
      });
    }

    if (!rent_start_date || !rent_end_date) {
      return res.status(400).json({
        success: false,
        message: "rent_start_date and rent_end_date are required",
      });
    }

    //  এটা role-based logic। admin চাইলে অন্য customer-এর জন্য booking দিতে পারে, customer হলে নিজের id use হবে। এটা না থাকলে admin সুবিধা কাজ করত না, বা customer অন্যের নামে booking দিতে পারত।
    const resolvedCustomerId = user.role === "admin" && customer_id ? customer_id : user.id;

    const booking = await bookingServices.createBooking(
      resolvedCustomerId,
      vehicle_id,
      rent_start_date,
      rent_end_date
    );

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// admin সব booking, customer নিজের booking
const getBookings = async (req: Request, res: Response) => {
  try {
    const user = getUser(req);

    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }
    const bookings = await bookingServices.getBookings(user);

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// single booking details
const getSingleBooking = async (req: Request, res: Response) => {
  try {
    const user = getUser(req);
    const bookingId = req.params.bookingId as string;

    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    //  User pass করা খুব জরুরি, কারণ service ownership check করে। 
    // এটা না থাকলে customer অন্যের booking দেখতে পারত।
    const booking = await bookingServices.getSingleBooking(bookingId, user);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking retrieved successfully",
      data: booking,
    });
  } catch (err: any) {
    res.status(err.message === "Booking not found or access denied" ? 403 : 500).json({
      success: false,
      message: err.message,
    });
  }
};


// status = cancelled | returned
// customer cancel, admin return

const updateBooking = async (req: Request, res: Response) => {
  try {
    const user = getUser(req);
    const bookingId = req.params.bookingId;
    const { status } = req.body;

    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'status is required: "cancelled" or "returned"',
      });
    }

    let result;

    // customer cancel করবে
    if (status === "cancelled") {
      result = await bookingServices.cancelBooking(bookingId as string, user.id);
    }
    // admin return mark করবে
    else if (status === "returned") {
      if (user.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Only admin can mark booking as returned",
        });
      }

      result = await bookingServices.returnBooking(bookingId as string);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Use "cancelled" or "returned"',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Booking ${status} successful`,
      data: result,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};


// POST /api/v1/bookings/auto-return
// system/cron job call করবে | cron হলো automatic schedule system

const autoReturnBookings = async (req: Request, res: Response) => {
  try {
    const result = await bookingServices.autoReturnBookings();

    return res.status(200).json({
      success: true,
      message: `Auto return completed. ${result.returned} booking(s) marked as returned.`,
      data: result,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =====================================================
// exports
// =====================================================
export const bookingControllers = {
  createBooking,
  getBookings,
  getSingleBooking,
  updateBooking,
  autoReturnBookings,
};