// Logger Middleware
// প্রতিটা HTTP request এর তথ্য console এ দেখাবে (method, url, status code, response time)

import { NextFunction, Request, Response } from "express";
const logger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now(); // request শুরুর সময়

  res.on("finish", () => {
    const duration = Date.now() - start; // কতক্ষণ লাগলো

    // status code অনুযায়ী আলাদা label
    const statusIcon =
      res.statusCode >= 500 ? "ERROR" :    // server error
      res.statusCode >= 400 ? "WARN" :     // client error
      res.statusCode >= 300 ? "REDIRECT" : // redirect
      "INFO";                              // success

    console.log(
      `[${statusIcon}] [${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`
    );
  });

  next();
};

export default logger;