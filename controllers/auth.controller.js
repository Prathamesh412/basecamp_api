import User from "../Models/User.model.js";
import {
  sendEmail,
  emailVerificationMailgenContent,
} from "../utils/mail.utils.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const registerUser = async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const newUser = new User({
      username,
      email,
      password,
      role,
      isEmailVerified: false,
    });
    const { unHashedToken, hashedToken, tokenExpiry } =
      newUser.generateTemporaryToken();
    const refreshToken = newUser.generateRefreshToken();
    const accessToken = newUser.generateAccessToken();

    newUser.refreshToken = refreshToken;
    newUser.emailVerificationToken = hashedToken;
    newUser.emailVerificationExpiry = tokenExpiry;

    await newUser.save();

    await sendEmail({
      email: newUser?.email,
      subject: "Please verify your email",
      mailgenContent: emailVerificationMailgenContent(
        newUser.username,
        `${req.protocol}://${req.get(
          "host"
        )}/api/v1/users/verify-email/${unHashedToken}`
      ),
    });

    res.status(201).json({
      message: "User registered successfully",
      user: newUser,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (!existingUser) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await existingUser.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const accessToken = existingUser.generateAccessToken();
    const refreshToken = existingUser.generateRefreshToken();

    existingUser.refreshToken = refreshToken;
    await existingUser.save();

    const options = {
      httpOnly: true,
      secure: true,
      //   sameSite: "Strict",
      //   maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };

    // Options needed for production, doesn't work on localhost with http

    res
      .status(200)
      .cookie("accessToken", accessToken)
      .cookie("refreshToken", refreshToken)
      .json({
        message: "User logged in successfully",
        user: existingUser,
        accessToken,
        refreshToken,
      });
  } catch (error) {
    console.error("Error logging in user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const logoutUser = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });

  const options = {
    httpOnly: true,
    secure: true,
    //   sameSite: "Strict",
    //   maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };

  // Options needed for production, doesn't work on localhost with http

  res
    .status(200)
    .clearCookie("accessToken")
    .clearCookie("refreshToken")
    .json({ message: "User logged out successfully" });
};

const getCurrentUser = async (req, res) => {
  res.status(200).json({ user: req.user });
};

const verifyEmail = async (req, res) => {
  const { verificationToken } = req.params;

  if (!verificationToken) {
    return res.status(400).json({ message: "Invalid or missing token" });
  }

  let hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpiry: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;
  await user.save();

  res.status(200).json({ message: "Email verified successfully" });
};

const resendVerificationEmail = async (req, res) => {
  const user = req.user._id;

  const existingUser = await User.findById(user);
  if (!existingUser) {
    return res.status(404).json({ message: "User not found" });
  }

  if (existingUser.isEmailVerified) {
    return res.status(400).json({ message: "Email is already verified" });
  }

  const { unHashedToken, hashedToken, tokenExpiry } =
    existingUser.generateTemporaryToken();

  existingUser.emailVerificationToken = hashedToken;
  existingUser.emailVerificationExpiry = tokenExpiry;
  await existingUser.save();

  await sendEmail({
    email: existingUser?.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgenContent(
      existingUser.username,
      `${req.protocol}://${req.get(
        "host"
      )}/api/v1/users/verify-email/${unHashedToken}`
    ),
  });

  res.status(200).json({ message: "Verification email sent successfully" });
};

const refreshAcessToken = async (req, res) => {
  const { refreshToken } = req.cookies.refreshToken || req.body.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ message: "No refresh token provided" });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const user = await User.findById(decoded._id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(403).json({ message: "Invalid refresh token" });
    }

    const newAccessToken = user.generateAccessToken();
    const newRefreshToken = user.generateRefreshToken();

    user.refreshToken = newRefreshToken;
    await user.save();

    res
      .status(200)
      .cookie("accessToken", newAccessToken)
      .cookie("refreshToken", newRefreshToken)
      .json({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      });
  } catch (error) {
    console.error("Error refreshing access token:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const forgotPasswordRequest = async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User does not exists", []);
  }

  const { unHashedToken, hashedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.forgotPasswordToken = hashedToken;
  user.forgotPasswordExpiry = tokenExpiry;

  user.save();

  await sendEmail({
    email: user?.email,
    subject: "Reset your password",
    mailgenContent: passwordResetMailgenContent(
      user.username,
      `${req.protocol}://${req.get(
        "host"
      )}/api/v1/users/reset-password/${unHashedToken}`
    ),
  });
  res.status(200).json({ message: "Password reset email sent successfully" });
};

const resetPassword = async (req, res) => {
  const { resetToken } = req.params;
  const { newPassword } = req.body;
  
  if (!resetToken) {
    return res.status(400).json({ message: "Invalid or missing token" });
  }

  let hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  const user = await User.findOne({
    forgotPasswordToken: hashedToken,
    forgotPasswordExpiry: { $gt: Date.now() },
  });
  if (!user) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }
  
  user.password = newPassword;
  user.forgotPasswordToken = undefined;
  user.forgotPasswordExpiry = undefined;
  await user.save();
  res.status(200).json({ message: "Password reset successfully" });
};

const changeCurrentPassword = async (req, res) => {
  const userId = req.user._id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const isPasswordCorrect = await user.isPasswordCorrect(currentPassword);
  if (!isPasswordCorrect) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({ message: "Password changed successfully" }); 

}

export {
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
};
