import type { Request, Response } from "express"
import type { FilterQuery, SortOrder } from "mongoose"
import { Product, type IProduct } from "../models/product.model"
import { uploadToCloudinary, uploadImages } from "../utils/cloudinary"

type UploadedFiles = { images?: Express.Multer.File[]; video?: Express.Multer.File[] } | undefined

const SORTS: Record<string, Record<string, SortOrder>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  "name-asc": { name: 1 },
  "name-desc": { name: -1 },
  featured: { featured: -1, createdAt: -1 },
}

const MAX_LIMIT = 100

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown error occurred")

/** Reads a query value that may be repeated (?type=a&type=b) or comma separated (?type=a,b). */
const queryList = (value: unknown): string[] => {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value]
  return raw
    .flatMap((v) => String(v).split(","))
    .map((v) => v.trim())
    .filter(Boolean)
}

/** Builds the Mongo filter shared by the public shop and the admin list. */
const buildFilter = (query: Request["query"]): FilterQuery<IProduct> => {
  const filter: FilterQuery<IProduct> = {}
  const and: FilterQuery<IProduct>[] = []

  const search = typeof query.search === "string" ? query.search.trim() : ""
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i")
    and.push({ $or: [{ name: rx }, { description: rx }, { category: rx }, { type: rx }, { brand: rx }, { id: rx }] })
  }

  const categories = queryList(query.category)
  if (categories.length) filter.category = { $in: categories }

  const types = queryList(query.type)
  if (types.length) filter.type = { $in: types }

  const brands = queryList(query.brand)
  if (brands.length) filter.brand = { $in: brands }

  // Application is stored as "Roof, Basement" so match any selected area inside the list.
  const applications = queryList(query.application)
  if (applications.length) {
    and.push({ $or: applications.map((a) => ({ application: new RegExp(`(^|,\\s*)${escapeRegex(a)}(\\s*,|$)`, "i") })) })
  }

  if (query.inStock === "true") filter.inStock = true
  if (query.inStock === "false") filter.inStock = false
  if (query.featured === "true") filter.featured = true

  const minPrice = Number(query.minPrice)
  const maxPrice = Number(query.maxPrice)
  if (query.minPrice !== undefined && !Number.isNaN(minPrice)) filter.price = { ...filter.price, $gte: minPrice }
  if (query.maxPrice !== undefined && !Number.isNaN(maxPrice)) filter.price = { ...filter.price, $lte: maxPrice }

  if (and.length) filter.$and = and
  return filter
}

/**
 * GET /products and GET /products/shop
 * With ?page= the response is { products, pagination }. Without it, a plain array (kept for older callers).
 */
export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter = buildFilter(req.query)
    const sort = SORTS[String(req.query.sort)] || SORTS.newest

    if (req.query.page === undefined) {
      res.json(await Product.find(filter).sort(sort))
      return
    }

    const limit = Math.min(Math.max(Number.parseInt(String(req.query.limit)) || 12, 1), MAX_LIMIT)
    const total = await Product.countDocuments(filter)
    const totalPages = Math.max(Math.ceil(total / limit), 1)
    const page = Math.min(Math.max(Number.parseInt(String(req.query.page)) || 1, 1), totalPages)

    const products = await Product.find(filter)
      .sort({ ...sort, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    res.json({
      products,
      pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    })
  } catch (error: unknown) {
    console.error("Error fetching products:", error)
    res.status(500).json({ message: "Error fetching products", error: errorMessage(error) })
  }
}

/** GET /products/filters: the values that actually exist in the catalogue, for filter dropdowns. */
export const getProductFilters = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [categories, types, brands, applicationValues, priceStats, counts] = await Promise.all([
      Product.distinct("category"),
      Product.distinct("type"),
      Product.distinct("brand"),
      Product.distinct("application"),
      Product.aggregate([{ $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } }]),
      Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    ])

    const applications = [
      ...new Set(
        (applicationValues as string[]).flatMap((v) => (v || "").split(",")).map((v) => v.trim()).filter(Boolean),
      ),
    ].sort()

    const clean = (values: unknown[]) => (values as string[]).filter((v) => v && v.trim()).sort()

    res.json({
      categories: clean(categories),
      types: clean(types),
      brands: clean(brands),
      applications,
      categoryCounts: Object.fromEntries(counts.map((c: { _id: string; count: number }) => [c._id, c.count])),
      priceRange: { min: priceStats[0]?.min ?? 0, max: priceStats[0]?.max ?? 0 },
    })
  } catch (error: unknown) {
    console.error("Error fetching product filters:", error)
    res.status(500).json({ message: "Error fetching product filters", error: errorMessage(error) })
  }
}

/** GET /products/featured?limit=8: featured products first, topped up with the newest in-stock ones. */
export const getFeaturedProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(String(req.query.limit)) || 8, 1), 24)
    const featured = await Product.find({ featured: true, inStock: true }).sort({ updatedAt: -1 }).limit(limit)

    if (featured.length < limit) {
      const extra = await Product.find({ inStock: true, _id: { $nin: featured.map((p) => p._id) } })
        .sort({ createdAt: -1 })
        .limit(limit - featured.length)
      featured.push(...extra)
    }

    res.json(featured)
  } catch (error: unknown) {
    console.error("Error fetching featured products:", error)
    res.status(500).json({ message: "Error fetching featured products", error: errorMessage(error) })
  }
}

const findByAnyId = async (id: string) =>
  (await Product.findById(id).catch(() => null)) || (await Product.findOne({ id }))

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await findByAnyId(req.params.id)
    if (!product) {
      res.status(404).json({ message: "Product not found" })
      return
    }
    res.json(product)
  } catch (error: unknown) {
    console.error("Error fetching product:", error)
    res.status(500).json({ message: "Error fetching product", error: errorMessage(error) })
  }
}

// ---------- create / update ----------

const toList = (value: unknown): string[] => {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? [value] : []
  return raw.map((v) => String(v).trim()).filter(Boolean)
}

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "")

const toBool = (value: unknown, fallback: boolean) =>
  value === undefined ? fallback : value === true || value === "true" || value === "on"

/** Turns the multipart body into product fields and returns validation errors, if any. */
const parseBody = (body: Record<string, unknown>) => {
  const errors: Record<string, string> = {}

  const name = str(body.name)
  const category = str(body.category)
  const type = str(body.type)
  const description = str(body.description)
  const price = Number(body.price)
  const durationRaw = str(body.durationYears)
  const durationYears = durationRaw === "" ? 0 : Number(durationRaw)

  if (!name) errors.name = "Product name is required"
  if (!category) errors.category = "Category is required"
  if (!type) errors.type = "Product type is required"
  if (description.length < 20) errors.description = "Description must be at least 20 characters"
  if (body.price === undefined || body.price === "" || Number.isNaN(price) || price <= 0)
    errors.price = "Price must be a positive number"
  if (Number.isNaN(durationYears) || durationYears < 0) errors.durationYears = "Durability must be 0 or more years"

  const data = {
    name,
    price,
    brand: str(body.brand) || "Trinity",
    category,
    type,
    packSize: str(body.packSize),
    coverage: str(body.coverage),
    application: toList(body.application).join(", "),
    waterproofingRating: str(body.waterproofingRating),
    durationYears,
    description,
    details: toList(body.details),
    applicationInstructions: toList(body.applicationInstructions),
    inStock: toBool(body.inStock, true),
    featured: toBool(body.featured, false),
    seoTitle: str(body.seoTitle),
    seoDescription: str(body.seoDescription),
    seoKeywords: str(body.seoKeywords),
  }

  return { data, errors }
}

const uploadMedia = async (files: UploadedFiles) => {
  const images = files?.images?.length ? await uploadImages(files.images, "products") : []
  const video = files?.video?.length ? await uploadToCloudinary(files.video[0].buffer, "products/videos") : ""
  return { images, video }
}

/**
 * Applies the order chosen in the form. imageOrder is a JSON array of kept URLs and "new:<n>" markers
 * for the n-th uploaded file. Unknown entries are ignored and anything left over is appended.
 */
const orderImages = (rawOrder: unknown, kept: string[], uploaded: string[]): string[] => {
  let order: unknown
  try {
    order = typeof rawOrder === "string" ? JSON.parse(rawOrder) : undefined
  } catch {
    order = undefined
  }
  if (!Array.isArray(order)) return [...kept, ...uploaded]

  const result: string[] = []
  for (const entry of order) {
    if (typeof entry !== "string") continue
    const match = /^new:(\d+)$/.exec(entry)
    const url = match ? uploaded[Number(match[1])] : kept.includes(entry) ? entry : undefined
    if (url && !result.includes(url)) result.push(url)
  }
  for (const url of [...kept, ...uploaded]) if (!result.includes(url)) result.push(url)
  return result
}

const makeProductId = () => `TW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, errors } = parseBody(req.body || {})
    const files = req.files as UploadedFiles

    if (!files?.images?.length) errors.images = "At least one product image is required"
    if (Object.keys(errors).length) {
      res.status(400).json({ message: "Please fix the highlighted fields", errors })
      return
    }

    const id = str(req.body.id) || makeProductId()
    if (await Product.exists({ id })) {
      res.status(409).json({ message: "A product with this ID already exists", errors: { id: "Already in use" } })
      return
    }

    let media
    try {
      media = await uploadMedia(files)
    } catch (uploadError: unknown) {
      console.error("Media upload failed:", uploadError)
      res.status(400).json({ message: "Failed to upload media", error: errorMessage(uploadError) })
      return
    }

    const product = await Product.create({
      ...data,
      id,
      images: orderImages(req.body.imageOrder, [], media.images),
      video: media.video || str(req.body.videoUrl),
    })

    res.status(201).json(product)
  } catch (error: unknown) {
    console.error("Error creating product:", error)
    res.status(400).json({ message: "Error creating product", error: errorMessage(error) })
  }
}

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await findByAnyId(req.params.id)
    if (!existing) {
      res.status(404).json({ message: "Product not found" })
      return
    }

    const { data, errors } = parseBody(req.body || {})
    const files = req.files as UploadedFiles
    const keptImages = toList(req.body.existingImages)

    if (!keptImages.length && !files?.images?.length) errors.images = "At least one product image is required"
    if (Object.keys(errors).length) {
      res.status(400).json({ message: "Please fix the highlighted fields", errors })
      return
    }

    let media
    try {
      media = await uploadMedia(files)
    } catch (uploadError: unknown) {
      console.error("Media upload failed:", uploadError)
      res.status(400).json({ message: "Failed to upload media", error: errorMessage(uploadError) })
      return
    }

    // removeVideo=true clears the video; a new upload replaces it; otherwise keep the current one.
    const video = media.video || (toBool(req.body.removeVideo, false) ? "" : str(req.body.videoUrl) || existing.video)

    const product = await Product.findByIdAndUpdate(
      existing._id,
      { ...data, images: orderImages(req.body.imageOrder, keptImages, media.images), video },
      { new: true, runValidators: true },
    )

    res.json(product)
  } catch (error: unknown) {
    console.error("Error updating product:", error)
    res.status(400).json({ message: "Error updating product", error: errorMessage(error) })
  }
}

/** PATCH /products/:id/status: quick toggles from the admin table ({ inStock?, featured? }). */
export const updateProductStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const update: Partial<Pick<IProduct, "inStock" | "featured">> = {}
    if (typeof req.body.inStock === "boolean") update.inStock = req.body.inStock
    if (typeof req.body.featured === "boolean") update.featured = req.body.featured
    if (!Object.keys(update).length) {
      res.status(400).json({ message: "Nothing to update" })
      return
    }

    const existing = await findByAnyId(req.params.id)
    if (!existing) {
      res.status(404).json({ message: "Product not found" })
      return
    }

    const product = await Product.findByIdAndUpdate(existing._id, update, { new: true })
    res.json(product)
  } catch (error: unknown) {
    console.error("Error updating product status:", error)
    res.status(400).json({ message: "Error updating product", error: errorMessage(error) })
  }
}

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await findByAnyId(req.params.id)
    if (!existing) {
      res.status(404).json({ message: "Product not found" })
      return
    }
    await existing.deleteOne()
    res.json({ message: "Product deleted successfully" })
  } catch (error: unknown) {
    console.error("Error deleting product:", error)
    res.status(500).json({ message: "Error deleting product", error: errorMessage(error) })
  }
}
