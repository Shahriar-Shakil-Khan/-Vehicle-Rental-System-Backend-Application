import { Request, Response } from "express";
import { authServices } from "./auth.service";



const userRegistration = async (req: Request, res: Response) => {
  try {
    const data = await authServices.userRegistration(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data,
    });
  } catch (err: any) {
    res.status(err.message === "Email already in use" ? 409 : 400).json({
      success: false,
      message: err.message,
    });
  }
};


const userLogin = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const data = await authServices.userLogin(email, password);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data,
    });
  } catch (err: any) {
    res
      .status(
        err.message === "User not found" ? 404 : err.message === "Invalid password"? 401 : 400
      )
      .json({
        success: false,
        message: err.message,
      });
  }
};

export const authControllers = {
    userRegistration,
    userLogin,

}