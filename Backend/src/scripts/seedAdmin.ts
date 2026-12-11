/**
 * Creates or updates the site administrator.
 *
 *   npm run seed:admin
 *
 * Reads from Backend/.env:
 *   ADMIN_NAME      display name           (default "Sujan Amagain")
 *   ADMIN_USERNAME  login username         (default "sujan")
 *   ADMIN_EMAIL     login email            (required)
 *   ADMIN_PASSWORD  login password         (required, at least 10 characters)
 *
 * Running it again resets that admin's password to ADMIN_PASSWORD. Other admins are left alone.
 */
import mongoose from "mongoose"
import dotenv from "dotenv"
import { Admin } from "../models/admin.model"

dotenv.config()

async function seedAdmin() {
  const uri = process.env.MONGO_URI
  const fullName = (process.env.ADMIN_NAME || "Sujan Amagain").trim()
  const username = (process.env.ADMIN_USERNAME || "sujan").trim()
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || ""

  if (!uri) throw new Error("MONGO_URI is not set in .env")
  if (!email) throw new Error("ADMIN_EMAIL is not set in .env")
  if (password.length < 10) throw new Error("ADMIN_PASSWORD in .env must be at least 10 characters")

  await mongoose.connect(uri)

  let admin = await Admin.findOne({ $or: [{ email }, { username }] }).select("+password")
  if (admin) {
    admin.set({ fullName, username, email, password, role: "admin", status: "active" })
    await admin.save() // pre-save hook hashes the password
    console.log(`Updated admin ${fullName} <${email}>`)
  } else {
    admin = await Admin.create({ fullName, username, email, password, role: "admin", status: "active" })
    console.log(`Created admin ${fullName} <${email}>`)
  }

  console.log(`Log in at /admin/login with ${email} and the ADMIN_PASSWORD from .env`)
  await mongoose.disconnect()
}

if (require.main === module) {
  seedAdmin().catch(async (error) => {
    console.error("Admin seeding failed:", error instanceof Error ? error.message : error)
    await mongoose.disconnect()
    process.exit(1)
  })
}

export default seedAdmin
