import express from "express"
import {
  createProduct,
  getProducts,
  getProductById,
  getProductFilters,
  getFeaturedProducts,
  updateProduct,
  updateProductStatus,
  deleteProduct,
} from "../controllers/product.controller"
import { uploadFiles } from "../utils/multer"
import { asyncHandler } from "../utils/asyncHandler.utils"
import { requireAdmin } from "../middleware/adminAuth.middleware"

const router = express.Router()

// Public. Specific paths must come before "/:id".
router.get("/", asyncHandler(getProducts))
router.get("/shop", asyncHandler(getProducts))
router.get("/filters", asyncHandler(getProductFilters))
router.get("/featured", asyncHandler(getFeaturedProducts))
router.get("/:id", asyncHandler(getProductById))

// Admin only
router.post("/", requireAdmin, uploadFiles, asyncHandler(createProduct))
router.put("/:id", requireAdmin, uploadFiles, asyncHandler(updateProduct))
router.patch("/:id/status", requireAdmin, asyncHandler(updateProductStatus))
router.delete("/:id", requireAdmin, asyncHandler(deleteProduct))

export default router
