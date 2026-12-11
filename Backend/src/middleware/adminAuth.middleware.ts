import type { Request, Response, NextFunction } from "express"
import { verifyToken } from "../utils/jwt.utils"
import { Admin } from "../models/admin.model"

/**
 * Allows the request only for a logged-in, active admin.
 * Customer tokens are signed with the same secret, so the token's userId must belong to the admins collection.
 */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const token = req.header("Authorization")?.replace("Bearer ", "")
  if (!token) {
    res.status(401).json({ message: "Admin login required", code: "NO_TOKEN" })
    return
  }

  try {
    const { userId } = verifyToken(token)
    const admin = await Admin.findById(userId).select("status role")
    if (!admin || admin.status !== "active") {
      res.status(403).json({ message: "Admin access required", code: "NOT_ADMIN" })
      return
    }
    req.user = { userId, role: admin.role }
    next()
  } catch (error) {
    const expired = error instanceof Error && error.name === "TokenExpiredError"
    res.status(401).json({
      message: expired ? "Your session has expired, please log in again" : "Invalid admin session",
      code: expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
    })
  }
}
