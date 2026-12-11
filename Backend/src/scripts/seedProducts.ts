/**
 * Brings the product catalogue in line with the current product form.
 *
 *   npm run seed:products            apply the changes
 *   npm run seed:products -- --dry   only print what would change
 *
 * - Every product is backed up to backups/products-<timestamp>.json before anything is written.
 * - The 11 products that were created with the old singing-bowl form are updated by _id with values
 *   taken from their own names and descriptions. Specs that are not known (e.g. warranty years) stay empty.
 * - On every product, leftover singing-bowl fields (size, tone, musicalNote, careInstructions, audio) are removed.
 * Safe to run more than once.
 */
import fs from "fs"
import path from "path"
import mongoose from "mongoose"
import dotenv from "dotenv"
import { Product } from "../models/product.model"

dotenv.config()

const LEGACY_FIELDS = { size: "", tone: "", musicalNote: "", careInstructions: "", audio: "" }

const SBR_PREP = [
  "Clean the surface thoroughly: remove dust, grease, oil and loose particles.",
  "Dampen the surface to a dark, matte finish without leaving standing water.",
  "Mix the latex with cement or mortar as specified and stir to a smooth, lump-free consistency.",
  "Apply the coating with a brush in two coats, the second at right angles to the first.",
  "Keep the finished coat moist (cure) for at least 3 days.",
]

const SBR_DETAILS = (pack: string) => [
  "Enhanced Adhesion: Improves the bonding strength of cement-based mixes, ensuring a strong and durable connection to various surfaces.",
  "Waterproofing Capability: Effectively prevents water infiltration, making it ideal for high-moisture areas such as basements and terraces.",
  "Increased Flexibility: Adds flexibility to cement coatings, reducing cracking caused by movement or temperature changes.",
  "Long-Lasting Durability: Boosts the longevity of repairs and coatings against wear, weathering and water damage.",
  "Versatile Application: Suitable for waterproofing walls, floors and exposed concrete surfaces.",
  "Easy to Use: Simple to mix with cement or mortar for a smooth, consistent finish.",
  `Pack Size: ${pack} pack.`,
  "Non-Toxic and Safe: Suitable for residential and commercial use.",
]

const MEMBRANE_DETAILS = (gsm: number) => [
  "Material: PP/PE composite for enhanced durability",
  `Weight: ${gsm} GSM`,
  "Roll Size: 1 m × 50 m (50 m² per roll)",
  "Application: Effective on roofs, basements, terraces and other waterproofing needs",
  "Weather-Resistant: Protects against extreme temperatures and UV rays",
]

const MEMBRANE_STEPS = [
  "Clean the surface and remove sharp projections, dust and loose material.",
  "Lay the membrane starting from the lowest point, overlapping each roll by at least 10 cm.",
  "Bond or seal all overlaps and edges so no water can get underneath.",
  "Protect the finished membrane with a screed or protective layer before further work.",
]

type Seed = { _id: string; id: string; set: Record<string, unknown> }

const SEEDS: Seed[] = [
  {
    _id: "697c86af278f8e5bb46577b2",
    id: "TW-0001",
    set: {
      type: "Sheet Membrane",
      category: "Membrane Water Proofing",
      packSize: "1 m × 50 m roll",
      coverage: "50 m² per roll",
      application: "Roof, Terrace, Basement",
      details: MEMBRANE_DETAILS(400),
      applicationInstructions: MEMBRANE_STEPS,
    },
  },
  {
    _id: "697c89e0278f8e5bb46577ba",
    id: "TW-0002",
    set: {
      type: "Sheet Membrane",
      category: "Membrane Water Proofing",
      packSize: "1 m × 50 m roll",
      coverage: "50 m² per roll",
      application: "Roof, Terrace, Basement",
      details: MEMBRANE_DETAILS(300),
      applicationInstructions: MEMBRANE_STEPS,
    },
  },
  {
    // The stored description was about electrical connectors; this is a quick-set leak plug.
    _id: "697c8d0e278f8e5bb46577bf",
    id: "TW-0003",
    set: {
      type: "Leak Plug / Quick-Set Cement",
      category: "Repair Products",
      packSize: "1 kg",
      application: "Basement, Water Tank, Foundation",
      description:
        "Instant Plug (Quick Set) is a rapid-setting cementitious powder that stops active water leaks within minutes. Mixed with a little water, it hardens quickly even under running water, making it ideal for plugging leaks through cracks, holes and joints in basements, water tanks, foundations and other concrete or masonry structures before final waterproofing.",
      details: [
        "Rapid Setting: Hardens within minutes to stop active water leaks.",
        "Works Under Water Pressure: Seals running leaks through cracks, holes and joints.",
        "Non-Shrink: Expands slightly as it sets for a tight, permanent plug.",
        "Versatile: Suitable for concrete and masonry in basements, tanks and foundations.",
        "Pack Size: 1 kg.",
      ],
      applicationInstructions: [
        "Cut the leaking crack or hole into a V or undercut shape and remove loose material.",
        "Mix only a small amount of powder with water at a time to a stiff putty.",
        "Press the mix firmly into the leak with a gloved hand and hold it until it sets.",
        "Once the leak has stopped, cover the area with a waterproof coating.",
      ],
    },
  },
  {
    _id: "697c9207278f8e5bb46577d5",
    id: "TW-0004",
    set: {
      type: "SBR Latex / Bonding Agent",
      category: "Water Proofing Coating",
      packSize: "10 kg",
      application: "Terrace, Balcony, Basement, Bathroom",
      applicationInstructions: SBR_PREP,
    },
  },
  {
    _id: "697c93f4278f8e5bb46577e9",
    id: "TW-0005",
    set: {
      type: "SBR Latex / Bonding Agent",
      category: "Water Proofing Coating",
      packSize: "20 kg",
      application: "Terrace, Basement, Exterior Wall, Floor",
      details: SBR_DETAILS("20 kg"),
      applicationInstructions: SBR_PREP,
    },
  },
  {
    _id: "697c95c7278f8e5bb46577ec",
    id: "TW-0006",
    set: {
      type: "SBR Latex / Bonding Agent",
      category: "Water Proofing Coating",
      packSize: "5 kg",
      application: "Terrace, Basement, Exterior Wall, Floor",
      details: SBR_DETAILS("5 kg"),
      applicationInstructions: SBR_PREP,
    },
  },
  {
    _id: "697c97ad278f8e5bb46577f3",
    id: "TW-0007",
    set: {
      type: "SBR Latex / Bonding Agent",
      category: "Water Proofing Coating",
      packSize: "1 kg",
      application: "Basement, Bathroom",
      details: SBR_DETAILS("1 kg"),
      applicationInstructions: SBR_PREP,
    },
  },
  {
    _id: "697c993f278f8e5bb46577f5",
    id: "TW-0008",
    set: {
      type: "Acrylic Coating",
      category: "Water Proofing Coating",
      application: "Bathroom, Kitchen, Exterior Wall",
      applicationInstructions: [
        "Clean the surface thoroughly: remove dust, grease, oil and loose material.",
        "Saturate the surface with water for 1 hour, then remove standing water.",
        "Stir the coating well; it is single component and needs no mixing with other products.",
        "Apply two coats with a brush or roller, letting the first coat dry before the second.",
      ],
    },
  },
  {
    _id: "697c9c6b278f8e5bb465782e",
    id: "TW-0009",
    set: {
      type: "Polymer Bonding Agent",
      category: "Repair Products",
      packSize: "15 kg",
      application: "Floor, Interior Wall, Exterior Wall",
      coverage: "",
      waterproofingRating: "",
      durationYears: 0,
      applicationInstructions: [
        "Clean the surface completely: remove dust, oil, grease and laitance.",
        "Wet the surface thoroughly and remove standing water.",
        "Mix with cement, mortar or plaster as specified and apply while the mix is workable.",
      ],
    },
  },
  {
    _id: "697c9e27278f8e5bb4657830",
    id: "TW-0010",
    set: {
      type: "Concrete Admixture",
      category: "Repair Products",
      packSize: "50 kg",
      application: "Floor, Concrete Structure",
      applicationInstructions: [
        "Add to the concrete or paver mix during batching; no special surface preparation is needed.",
        "Mix thoroughly so the accelerator is evenly distributed before placing.",
      ],
    },
  },
  {
    _id: "697c9f38278f8e5bb4657832",
    id: "TW-0011",
    set: {
      type: "Concrete Admixture",
      category: "Repair Products",
      packSize: "50 kg",
      application: "Concrete Structure",
      coverage: "",
      waterproofingRating: "",
      durationYears: 0,
      applicationInstructions: [
        "Add to the concrete mix with the gauging water using standard batching procedures.",
        "Do not exceed the recommended dosage; trial mixes are advised for high-strength concrete.",
      ],
    },
  },
]

async function seedProducts() {
  const dryRun = process.argv.includes("--dry")
  const uri = process.env.MONGO_URI
  if (!uri) throw new Error("MONGO_URI is not set in .env")

  await mongoose.connect(uri)
  const col = mongoose.connection.collection("products")
  console.log(`Connected. ${dryRun ? "DRY RUN: nothing will be written." : ""}`)

  // 1. Backup
  const all = await col.find({}).toArray()
  const backupDir = path.resolve(__dirname, "../../backups")
  fs.mkdirSync(backupDir, { recursive: true })
  const backupFile = path.join(backupDir, `products-${new Date().toISOString().replace(/[:.]/g, "-")}.json`)
  fs.writeFileSync(backupFile, JSON.stringify(all, null, 2))
  console.log(`Backed up ${all.length} products to ${backupFile}`)

  // 2. Known products
  let updated = 0
  for (const seed of SEEDS) {
    const _id = new mongoose.Types.ObjectId(seed._id)
    const current = all.find((p) => String(p._id) === seed._id)
    if (!current) {
      console.log(`- skip ${seed._id}: not in the database`)
      continue
    }

    const clash = await col.findOne({ id: seed.id, _id: { $ne: _id } })
    const set: Record<string, unknown> = { featured: current.featured ?? false, ...seed.set, ...(clash ? {} : { id: seed.id }) }

    console.log(`- ${current.name}\n    id ${current.id} -> ${set.id ?? current.id}, type "${current.type}" -> "${set.type}", category "${current.category}" -> "${set.category}"`)
    if (!dryRun) {
      await col.updateOne({ _id }, { $set: set, $unset: LEGACY_FIELDS })
      updated++
    }
  }

  // 3. Every product: drop legacy fields and fill defaults the new form expects.
  if (!dryRun) {
    const cleaned = await col.updateMany({}, { $unset: LEGACY_FIELDS })
    for (const [field, value] of Object.entries({
      packSize: "",
      coverage: "",
      application: "",
      waterproofingRating: "",
      durationYears: 0,
      featured: false,
      applicationInstructions: [],
      details: [],
    })) {
      await col.updateMany({ [field]: { $exists: false } }, { $set: { [field]: value } })
    }
    console.log(`Updated ${updated} known products; cleaned legacy fields on ${cleaned.modifiedCount} products.`)

    // Confirm every product now passes the schema.
    const invalid: string[] = []
    for (const doc of await Product.find({})) {
      const err = doc.validateSync()
      if (err) invalid.push(`${doc.name}: ${Object.keys(err.errors).join(", ")}`)
    }
    console.log(invalid.length ? `Products still failing validation:\n  ${invalid.join("\n  ")}` : "All products pass validation.")
  }

  await mongoose.disconnect()
}

if (require.main === module) {
  seedProducts().catch(async (error) => {
    console.error("Product seeding failed:", error instanceof Error ? error.message : error)
    await mongoose.disconnect()
    process.exit(1)
  })
}

export default seedProducts
