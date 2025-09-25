import Router from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  verifyEmail,
  resendVerificationEmail,
  refreshAcessToken,
  forgotPasswordRequest,
  resetPassword,
  changeCurrentPassword,
} from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validators.middleware.js";
import {
  userRegisterValidator,
  userLoginValidator,
  userChangeCurrentPasswordValidator,
  userForgotPasswordValidator,
  userResetForgotPasswordValidator
} from "../validators/index.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

//router.post('/register', registerUser); // User registration route

router.post("/register", userRegisterValidator(), validate, registerUser); // User registration route
router.post("/login", userLoginValidator(), validate, loginUser); // User login route
router.post("/logout", verifyJWT, logoutUser); // User logout route

router.get("/verify-email/:verificationToken", verifyEmail); // Email verification route
router.post(
  "/resend-verification-email",
  userLoginValidator(),
  validate,
  resendVerificationEmail
); // Resend verification email route

router.get("/current-user", verifyJWT, getCurrentUser); // Get current user route

router.post("/refresh-token", refreshAcessToken); // Refresh access token route

router.post(
  "/forgot-password",
  userForgotPasswordValidator(),
  validate,
  forgotPasswordRequest
); // Forgot password request route

router.post(
  "/reset-password/:resetToken",
  userResetForgotPasswordValidator(),
  validate,
  resetPassword
); // Reset password route

router.post(
  "/change-password",
  verifyJWT,
  userChangeCurrentPasswordValidator(),
  validate,
  changeCurrentPassword
); // Change current password route


export default router;
