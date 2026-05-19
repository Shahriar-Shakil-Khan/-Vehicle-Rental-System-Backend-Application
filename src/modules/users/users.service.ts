import { pool } from "../../config/db";
import bcrypt from "bcryptjs";

const getUser = async () => {
  // ✅ FIX: SELECT * এর বদলে password বাদ দেওয়া হয়েছে
  const result = await pool.query(
    `SELECT id, name, email, phone, role FROM users`
  );
  return result;
};

const userUpdate = async (name: string, email: string, password: string, phone: string, role: string, id: string) => {

  const hashedPass = password ? await bcrypt.hash(password, 10) : null;

  const result = await pool.query(
    `UPDATE users
     SET
       name = COALESCE($1, name),
       email = COALESCE($2, email),
       password = COALESCE($3, password),
       phone = COALESCE($4, phone),
       role = COALESCE($5, role)
     WHERE id = $6
     RETURNING id, name, email, phone, role`,
    [name, email, hashedPass, phone, role, id]
  );

  if (result.rows.length === 0) {
    throw new Error("User not found");
  }

  return result;
};


const userDelete = async (id: string) => {

  const { rows } = await pool.query(
    `SELECT id FROM bookings WHERE customer_id = $1 AND status = 'active'`, [id]
  );

  if (rows.length) throw new Error("User has active bookings");

  return await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id, name, email, phone, role`, // ✅ FIX: RETURNING * এর বদলে password বাদ
    [id]
  );
};


export const usersServices = {
  getUser,
  userUpdate,
  userDelete,
}