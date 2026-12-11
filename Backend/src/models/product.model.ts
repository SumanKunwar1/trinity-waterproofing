import mongoose, { type Document } from "mongoose"

export interface IProduct extends Document {
  id: string
  name: string
  price: number
  brand: string
  category: string
  type: string
  packSize?: string
  coverage?: string
  application?: string
  waterproofingRating?: string
  durationYears?: number
  images: string[]
  video?: string
  description: string
  details: string[]
  applicationInstructions: string[]
  inStock: boolean
  featured: boolean
  rating: number
  reviewCount: number
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string
  createdAt: Date
  updatedAt: Date
}

const productSchema = new mongoose.Schema<IProduct>(
  {
    id: { type: String, required: true, unique: true, index: true, trim: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    brand: { type: String, default: "Trinity", trim: true },
    category: { type: String, required: true, trim: true, index: true },
    type: { type: String, required: true, trim: true },
    packSize: { type: String, trim: true, default: "" },
    coverage: { type: String, trim: true, default: "" },
    // Comma-separated list of application areas, e.g. "Roof, Basement, Bathroom"
    application: { type: String, trim: true, default: "" },
    waterproofingRating: { type: String, trim: true, default: "" },
    durationYears: { type: Number, min: 0, default: 0 },
    images: { type: [String], required: true },
    video: { type: String, default: "" },
    description: { type: String, required: true },
    details: { type: [String], default: [] },
    applicationInstructions: { type: [String], default: [] },
    inStock: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false, index: true },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    seoKeywords: { type: String, default: "" },
  },
  { timestamps: true },
)

export const Product = mongoose.model<IProduct>("Product", productSchema)
