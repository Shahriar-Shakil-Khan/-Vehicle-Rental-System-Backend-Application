import config from "../../config";
import jwt from 'jsonwebtoken';
import { pool } from "../../config/db";
import bcrypt from "bcryptjs";


const userRegistration = async (payload: Record<string, unknown>) => {
  const { name, email, password, phone, role } = payload;

  if (!name || !email || !password) {
    throw new Error("Name, email, and password are required");
  }

  const existing = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [email]
  );
  if (existing.rows.length > 0) {
    throw new Error("Email already in use");
  }

  const hashedPass = await bcrypt.hash(password as string, 10);

  const result = await pool.query(
    `INSERT INTO users(name, email, password, phone, role)
     VALUES($1, $2, $3, $4, $5)
     RETURNING id, name, email, phone, role`,  // RETURNING * এর বদলে password বাদ দেওয়া হয়েছে
    [name, email, hashedPass, phone, role]
  );

  return result.rows[0]; //  পুরো QueryResult এর বদলে শুধু row return
};


const userLogin = async (email: string, password: string) => {
  if (!email || !password) {
    throw new Error("Email and password are required");
  }

  const result = await pool.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  if (result.rows.length === 0) {
    throw new Error("User not found");
  }

  const user = result.rows[0];

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw new Error("Invalid password");
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    config.jwtSecret as string,
    { expiresIn: "7d" }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  };
};


export const authServices = {
  userRegistration,
  userLogin,
}