import { pool } from "../../config/db";
import { PoolClient } from "pg"; // ✅ FIX 2: withTransaction এ `any` এর বদলে PoolClient type

const BOOKING_STATUS = { ACTIVE: "active", CANCELLED: "cancelled", RETURNED: "returned" } as const;
const VEHICLE_STATUS = { AVAILABLE: "available", BOOKED: "booked"} as const;

// any type সরিয়ে proper interface বানানো হয়েছে
interface AuthUser {
  id: string;
  role: "admin" | "customer";
}

// transaction helper (একাধিক query একসাথে safeভাবে চালানোর জন্য)
const withTransaction = async <T>(callback: (client: PoolClient) => Promise<T>) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN"); // query (transaction শুরু করার জন্য)
    const result = await callback(client);
    await client.query("COMMIT"); // data base সব কিছু successful হলে permanently save করার জন্য 
    return result;
  } catch (error) {
    await client.query("ROLLBACK"); // error হলে আগের অবস্থায় ফিরিয়ে নেওয়ার জন্য
    throw error;
  } finally {
    client.release(); // connection pool-এ client ফেরত দেওয়ার জন্য
  }
};

const calcDays = (start: string, end: string) => {
  const startDate = new Date(start);
  const endDate = new Date(end);

  const startUTC = Date.UTC(
    startDate.getUTCFullYear(),
    startDate.getUTCMonth(),
    startDate.getUTCDate()
  );

  const endUTC = Date.UTC(
    endDate.getUTCFullYear(),
    endDate.getUTCMonth(),
    endDate.getUTCDate()
  );

  const diff = endUTC - startUTC;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days <= 0) {
    //impossible (গাড়ি নিবে 15 May ফেরত দিবে 10 May)
    throw new Error("rent_end_date must be after rent_start_date");
  }
  return days;
};

// 1) vehicle খুঁজে বের করা
// 2) vehicle available কি না দেখা
// 3) দিন calculate করা
// 4) total price বের করা
// 5) booking insert করা
// 6) vehicle booked mark করা

const createBooking = async (customerId: string, vehicleId: string, rentStartDate: string, rentEndDate: string
) => {
  return withTransaction(async (client) => {
    // UPDATE (একই গাড়ি একসাথে দুইজন বুক করতে না পারে)
    const vehicleResult = await client.query(
      `SELECT id, daily_rent_price, availability_status
       FROM vehicles
       WHERE id = $1
       FOR UPDATE`,
      [vehicleId]
    );

    if (vehicleResult.rows.length === 0) {
      // ✅ FIX 6: error message এ ID যোগ করা হয়েছে — debug সহজ হবে
      throw new Error(`Vehicle not found (id: ${vehicleId})`);
    }
    
    //Vehicle object ব্যবহার করার জন্য বারবার rows[0] লিখতে হতো
    const vehicle = vehicleResult.rows[0]; 

    // গাড়ি available না হলে booking হবে না
    if (vehicle.availability_status !== VEHICLE_STATUS.AVAILABLE) {
      throw new Error(`Vehicle is not available (id: ${vehicleId})`);
    }

    // কত দিনের জন্য booking
    const numberOfDays = calcDays(rentStartDate, rentEndDate);

    // ✅ FIX 5: total price — floating point precision ঠিক করা হয়েছে
    const totalPrice = parseFloat((Number(vehicle.daily_rent_price) * numberOfDays).toFixed(2));

    // booking insert
    const bookingResult = await client.query(
      `INSERT INTO bookings
        (customer_id, vehicle_id, rent_start_date, rent_end_date, total_price, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [customerId, vehicleId, rentStartDate, rentEndDate, totalPrice, BOOKING_STATUS.ACTIVE]
    );

    // booking create হলে vehicle booked হবে
    await client.query(
      `UPDATE vehicles
       SET availability_status = $1
       WHERE id = $2`,
      [VEHICLE_STATUS.BOOKED, vehicleId]
    );

    return bookingResult.rows[0];
  });
};

// admin সব booking দেখবে, customer নিজের booking দেখবে
// ✅ FIX 2: user parameter এ AuthUser interface ব্যবহার করা হয়েছে
const getBookings = async (user: AuthUser) => {
  if (!user?.id) {
    throw new Error("Unauthorized"); //লগইন ছাড়া access আটকাতে
  }
  // admin হলে সব booking
  if (user.role === "admin") {
    const { rows } = await pool.query(
      `SELECT
         b.*,
         u.name AS customer_name,
         u.email AS customer_email,
         v.vehicle_name,
         v.type AS vehicle_type
       FROM bookings b
       JOIN users u ON u.id = b.customer_id
       JOIN vehicles v ON v.id = b.vehicle_id`
    ); //bookings table এর সাথে users table connect করছে। এখানে bookings table এর সাথে vehicles table connect করছে।

    return rows;
  }

  // customer হলে শুধু নিজের booking
  const { rows } = await pool.query(
    `SELECT
       b.*,
       v.vehicle_name,
       v.type AS vehicle_type,
       v.daily_rent_price
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     WHERE b.customer_id = $1`,
    [user.id]
  );

  return rows;
};

// একক booking দেখার জন্য
// ✅ FIX 1: ownership check যোগ করা হয়েছে
// customer শুধু নিজের booking দেখতে পারবে
// admin সব booking দেখতে পারবে
const getSingleBooking = async (bookingId: string, user: AuthUser) => {
  // admin হলে সরাসরি সব booking দেখতে পারবে
  if (user.role === "admin") {
    const { rows } = await pool.query(
      `SELECT
         b.*,
         u.name AS customer_name,
         u.email AS customer_email,
         v.vehicle_name,
         v.type AS vehicle_type,
         v.daily_rent_price
       FROM bookings b
       JOIN users u ON u.id = b.customer_id
       JOIN vehicles v ON v.id = b.vehicle_id
       WHERE b.id = $1`,
      [bookingId]
    );
    return rows[0] ?? null;
  }

  // customer হলে শুধু নিজের booking দেখতে পারবে
  const { rows } = await pool.query(
    `SELECT
       b.*,
       u.name AS customer_name,
       u.email AS customer_email,
       v.vehicle_name,
       v.type AS vehicle_type,
       v.daily_rent_price
     FROM bookings b
     JOIN users u ON u.id = b.customer_id
     JOIN vehicles v ON v.id = b.vehicle_id
     WHERE b.id = $1 AND b.customer_id = $2`,
    [bookingId, user.id]
  );

  if (!rows[0]) {
    throw new Error("Booking not found or access denied");
  }

  return rows[0];
};


// PUT /api/v1/bookings/:bookingId
// customer cancel করবে
// শুধু active booking আর start date এর আগে cancel করা যাবে

const cancelBooking = async (bookingId: string, customerId: string) => {
  return withTransaction(async (client) => {
    const bookingResult = await client.query(
      `SELECT *
       FROM bookings
       WHERE id = $1 AND customer_id = $2
       FOR UPDATE`,
      [bookingId, customerId]
    );

    if (bookingResult.rows.length === 0) {
      // ✅ FIX 6: error message এ ID যোগ করা হয়েছে
      throw new Error(`Booking not found (id: ${bookingId})`);
    }
    const booking = bookingResult.rows[0];
    // শুধু active booking cancel হবে
    if (booking.status !== BOOKING_STATUS.ACTIVE) {
      throw new Error("Only active bookings can be cancelled");
    }
    // booking start হয়ে গেলে cancel করা যাবে না
    if (new Date() >= new Date(booking.rent_start_date)) {
      throw new Error("Cannot cancel after booking start date");
    }
    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [BOOKING_STATUS.CANCELLED, bookingId]
    );

    // cancel হলে vehicle আবার available হবে
    await client.query(
      `UPDATE vehicles
       SET availability_status = $1
       WHERE id = $2`,
      [VEHICLE_STATUS.AVAILABLE, booking.vehicle_id]
    );

    return updatedBooking.rows[0];
  });
};

// admin returned mark করবে
// returned হলে vehicle available হবে

const returnBooking = async (bookingId: string) => {
  return withTransaction(async (client) => {
    const bookingResult = await client.query(
      `SELECT *
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      // ✅ FIX 6: error message এ ID যোগ করা হয়েছে
      throw new Error(`Booking not found (id: ${bookingId})`);
    }

    const booking = bookingResult.rows[0];

    if (booking.status !== BOOKING_STATUS.ACTIVE) {
      throw new Error("Only active bookings can be marked as returned");
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [BOOKING_STATUS.RETURNED, bookingId]
    );

    // returned হলে vehicle available হবে
    await client.query(
      `UPDATE vehicles
       SET availability_status = $1
       WHERE id = $2`,
      [VEHICLE_STATUS.AVAILABLE, booking.vehicle_id]
    );

    return updatedBooking.rows[0];
  });
};

// System auto-return
// rent_end_date পার হয়ে গেলে active booking returned হবে
// vehicle-ও available হবে
const autoReturnBookings = async () => {
  return withTransaction(async (client) => {
    const expiredResult = await client.query(
      `SELECT id, vehicle_id
       FROM bookings
       WHERE status = $1
       AND rent_end_date < CURRENT_DATE
       FOR UPDATE`,
      [BOOKING_STATUS.ACTIVE]
    );

    const expiredBookings = expiredResult.rows;

    for (const booking of expiredBookings) {
      await client.query(
        `UPDATE bookings
         SET status = $1
         WHERE id = $2`,
        [BOOKING_STATUS.RETURNED, booking.id]
      );

      await client.query(
        `UPDATE vehicles
         SET availability_status = $1
         WHERE id = $2`,
        [VEHICLE_STATUS.AVAILABLE, booking.vehicle_id]
      );
    }

    return {
      returned: expiredBookings.length,
    };
  });
};

// Delete constraint 
// active booking থাকলে user delete করা যাবে না
const hasActiveBookingsByUserId = async (userId: string) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count      
     FROM bookings
     WHERE customer_id = $1 AND status = $2`,
    [userId, BOOKING_STATUS.ACTIVE]
  );
  return rows[0].count > 0;
}; //Aggregate function অনেক row এর উপর calculation করে একটা result দেয়।

// Delete constraint helper
// active booking থাকলে vehicle delete করা যাবে না
const hasActiveBookingsByVehicleId = async (vehicleId: string) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM bookings
     WHERE vehicle_id = $1 AND status = $2`,
    [vehicleId, BOOKING_STATUS.ACTIVE]
  );
  return rows[0].count > 0;
};

export const bookingServices = {
  createBooking,
  getBookings,
  getSingleBooking,
  cancelBooking,
  returnBooking,
  autoReturnBookings,
  hasActiveBookingsByUserId,
  hasActiveBookingsByVehicleId,
};