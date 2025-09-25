import User  from "../Models/User.model.js";
// import { ProjectMember } from "../models/projectmember.models.js";
// import { ApiError } from "../utils/api-error.js";
// import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken";

export const verifyJWT = async (req, res, next) => {

  const authHeader = req.header("Authorization")?.replace("Bearer ", "") || req.cookies?.accessToken


    if (!authHeader) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }
  
  try {
    const decoded = jwt.verify(authHeader, process.env.ACCESS_TOKEN_SECRET);
    console.log("Decoded JWT:", decoded);
    const user = await User.findById(decoded._id);

    if (!user) {
      return res.status(401).json({ message: "Unauthorized: User not found" });
    }

    req.user = decoded; // Attach decoded user info to request object
    next();
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized: Invalid token" });
  }

}

