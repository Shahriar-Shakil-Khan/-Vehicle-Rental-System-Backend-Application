import { Request, Response } from "express";
import { usersServices } from "./users.service";

const getUser = async (req: Request, res: Response) => {
    
  try {
   
    const result = await usersServices.getUser()

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      data: result.rows,
    });
  } catch (err: any) {
    res.status(err.message === "User not found" ? 404 : 500).json({
      success: false,
      message: err.message,
    });
  }
}


const userUpdate = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { name, email, password, phone, role } = req.body;
    const loggedInUser = req.user;

    if (loggedInUser?.role === "customer") {
       if (String(loggedInUser?.id) !== userId) {

    return res.status(403).json({
      success: false,
      message: "You can only update your own profile",
    });
  }
      if (role && role !== loggedInUser?.role) {
        return res.status(403).json({
          success: false,
          message: "Customers cannot change their role",
        });
      }
    }

    const result = await usersServices.userUpdate(
      name, email, password, phone,
      loggedInUser?.role === "admin" ? role : loggedInUser?.role,
      userId as string
    );

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: result.rows[0],
    });
  } catch (err: any) {
    res.status(err.message === "User not found" ? 404 : 500).json({
      success: false,
      message: err.message,
    });
  }
};


const userDelete = async (req: Request, res: Response) => {
  try {
    const result = await usersServices.userDelete(req.params.userId as string);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
      data: null,
    });
  } catch (err: any) {
    res.status(err.message === "User has active bookings" ? 400 : 500).json({
      success: false,
      message: err.message,
    });
  }
};



export const usersControllers = {
  
   getUser,
   userUpdate,
   userDelete

}



/*

const userUpdate = async (req: Request, res: Response) => {
  try {
    URL থেকে userId নাও (যেমন: /api/v1/users/5 → userId = "5")
    const { userId } = req.params;

    request body থেকে আপডেট করার ডেটা নাও
    const { name, email, password, phone, role } = req.body;

    JWT middleware থেকে লগইন করা ইউজারের তথ্য নাও
    const loggedInUser = req.user;

    যদি লগইন করা ইউজার customer হয় তাহলে বাড়তি চেক করো
    if (loggedInUser?.role === "customer") {

      customer শুধু নিজের প্রোফাইল আপডেট করতে পারবে, অন্যেরটা না
      if (loggedInUser?.id !== userId) {
        return res.status(403).json({
          success: false,
          message: "You can only update your own profile",
        });
      }

      customer নিজের role পরিবর্তন করতে পারবে না
      if (role && role !== loggedInUser?.role) {
        return res.status(403).json({
          success: false,
          message: "Customers cannot change their role",
        });
      }
    }

    service call করো — admin হলে যেকোনো role দিতে পারবে, customer হলে তার নিজের role রাখো
    const result = await usersServices.userUpdate(
      name, email, password, phone,
      loggedInUser?.role === "admin" ? role : loggedInUser?.role, // admin → নতুন role, customer → পুরনো role
      userId as string
    );

     সফলভাবে আপডেট হলে 200 পাঠাও এবং আপডেট হওয়া ডেটা রিটার্ন করো
    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: result.rows[0],
    });
  } catch (err: any) {
     User not found হলে 404, অন্য যেকোনো error হলে 500 পাঠাও
    res.status(err.message === "User not found" ? 404 : 500).json({
      success: false,
      message: err.message,
    });
  }
};

*/