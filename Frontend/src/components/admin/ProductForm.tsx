import type React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { X, Upload, Trash2, Plus, ArrowUp, ArrowDown, Star, ImageIcon, Video, AlertCircle, Loader2 } from "lucide-react"
import {
  productService,
  splitApplications,
  ApiError,
  type Product,
  type ProductFilters,
} from "../../services/product.service"

interface ProductFormProps {
  product?: Product | null
  filters?: ProductFilters | null
  onSaved: (product: Product, isNew: boolean) => void
  onCancel: () => void
}

// Company categories (also kept in the categories collection), merged with whatever the catalogue already uses.
const BASE_CATEGORIES = [
  "Water Proofing Coating",
  "Membrane Water Proofing",
  "Repair Products",
  "Epoxy Products",
  "Structure Strengthening & Retrofitting",
  "Cleaning Products",
  "Furniture Fittings",
]

const BASE_TYPES = [
  "Sheet Membrane",
  "Liquid Membrane",
  "Acrylic Coating",
  "Cementitious Coating",
  "Bituminous Coating",
  "Polyurethane Coating",
  "SBR Latex / Bonding Agent",
  "Polymer Bonding Agent",
  "Concrete Admixture",
  "Leak Plug / Quick-Set Cement",
  "Sealant",
  "Epoxy",
  "Tile Adhesive",
  "Cleaner",
]

const BASE_APPLICATIONS = [
  "Roof",
  "Terrace",
  "Balcony",
  "Basement",
  "Bathroom",
  "Kitchen",
  "Water Tank",
  "Swimming Pool",
  "Foundation",
  "Exterior Wall",
  "Interior Wall",
  "Floor",
  "Concrete Structure",
]

const BASE_BRANDS = ["Trinity", "MAK", "MAX"]

const GRADES = [
  { value: "", label: "Not specified" },
  { value: "Class A", label: "Class A: heavy duty / high water pressure" },
  { value: "Class B", label: "Class B: standard exposure" },
  { value: "Class C", label: "Class C: damp-proofing / light duty" },
]

const MAX_IMAGES = 8
const MAX_NEW_IMAGES = 5
const MAX_FILE_MB = 10
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"]

interface FormState {
  id: string
  name: string
  brand: string
  category: string
  type: string
  packSize: string
  price: string
  inStock: boolean
  featured: boolean
  coverage: string
  applications: string[]
  waterproofingRating: string
  durationYears: string
  description: string
  details: string[]
  applicationInstructions: string[]
  seoTitle: string
  seoDescription: string
  seoKeywords: string
}

/** One entry in the image list: either an uploaded URL or a new local file. */
type ImageItem = { kind: "url"; url: string } | { kind: "file"; file: File; preview: string }

const fromProduct = (p?: Product | null): FormState => ({
  id: p?.id || "",
  name: p?.name || "",
  brand: p?.brand || "Trinity",
  category: p?.category || "",
  type: p?.type || "",
  packSize: p?.packSize || "",
  price: p?.price ? String(p.price) : "",
  inStock: p?.inStock ?? true,
  featured: p?.featured ?? false,
  coverage: p?.coverage || "",
  applications: splitApplications(p?.application),
  waterproofingRating: p?.waterproofingRating || "",
  durationYears: p?.durationYears ? String(p.durationYears) : "",
  description: p?.description || "",
  details: p?.details?.length ? p.details : [""],
  applicationInstructions: p?.applicationInstructions?.length ? p.applicationInstructions : [""],
  seoTitle: p?.seoTitle || "",
  seoDescription: p?.seoDescription || "",
  seoKeywords: p?.seoKeywords || "",
})

const unique = (...lists: (string[] | undefined)[]) =>
  [...new Set(lists.flat().filter((v): v is string => !!v && !!v.trim()))].sort((a, b) => a.localeCompare(b))

const inputClass = (error?: string) =>
  `w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
    error ? "border-red-400 bg-red-50" : "border-gray-300"
  }`

const Field: React.FC<{ label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode; htmlFor?: string }> = ({
  label,
  required,
  error,
  hint,
  children,
  htmlFor,
}) => (
  <div>
    <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error ? (
      <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
        <AlertCircle size={12} /> {error}
      </p>
    ) : (
      hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>
    )}
  </div>
)

const Section: React.FC<{ title: string; description?: string; children: React.ReactNode }> = ({ title, description, children }) => (
  <section className="border border-gray-200 rounded-lg p-5 space-y-4">
    <div>
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
    </div>
    {children}
  </section>
)

const ProductForm: React.FC<ProductFormProps> = ({ product, filters, onSaved, onCancel }) => {
  const isEdit = !!product
  const initial = useMemo(() => fromProduct(product), [product])
  const [form, setForm] = useState<FormState>(initial)
  const [images, setImages] = useState<ImageItem[]>(() => (product?.images || []).map((url) => ({ kind: "url", url })))
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [existingVideo, setExistingVideo] = useState(product?.video || "")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<"details" | "seo">("details")
  const [customApplication, setCustomApplication] = useState("")
  const [dragOver, setDragOver] = useState(false)
  const firstErrorRef = useRef<HTMLDivElement>(null)

  const categories = unique(BASE_CATEGORIES, filters?.categories, form.category ? [form.category] : [])
  const types = unique(BASE_TYPES, filters?.types)
  const brands = unique(BASE_BRANDS, filters?.brands)
  const applicationOptions = unique(BASE_APPLICATIONS, filters?.applications, form.applications)

  // Release preview URLs when the form closes.
  useEffect(
    () => () => images.forEach((img) => img.kind === "file" && URL.revokeObjectURL(img.preview)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && handleCancel()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(initial) ||
    images.some((i) => i.kind === "file") ||
    images.length !== (product?.images?.length || 0) ||
    !!videoFile ||
    existingVideo !== (product?.video || "")

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }))
  }

  // ----- list fields (features, steps) -----
  type ListKey = "details" | "applicationInstructions"
  const updateList = (key: ListKey, index: number, value: string) =>
    set(key, form[key].map((item, i) => (i === index ? value : item)))
  const addListItem = (key: ListKey) => set(key, [...form[key], ""])
  const removeListItem = (key: ListKey, index: number) =>
    set(key, form[key].length > 1 ? form[key].filter((_, i) => i !== index) : [""])
  const moveListItem = (key: ListKey, index: number, dir: -1 | 1) => {
    const list = [...form[key]]
    const target = index + dir
    if (target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
    set(key, list)
  }

  // ----- application areas -----
  const toggleApplication = (value: string) =>
    set(
      "applications",
      form.applications.includes(value) ? form.applications.filter((a) => a !== value) : [...form.applications, value],
    )
  const addCustomApplication = () => {
    const value = customApplication.trim().replace(/,/g, "")
    if (value && !form.applications.some((a) => a.toLowerCase() === value.toLowerCase())) {
      set("applications", [...form.applications, value])
    }
    setCustomApplication("")
  }

  // ----- images -----
  const addImageFiles = (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    const rejected: string[] = []
    const accepted: ImageItem[] = []
    const newCount = images.filter((i) => i.kind === "file").length

    for (const file of files) {
      if (!IMAGE_TYPES.includes(file.type)) rejected.push(`${file.name}: not a JPG, PNG, GIF or WebP image`)
      else if (file.size > MAX_FILE_MB * 1024 * 1024) rejected.push(`${file.name}: larger than ${MAX_FILE_MB} MB`)
      else if (images.length + accepted.length >= MAX_IMAGES) rejected.push(`${file.name}: a product can have at most ${MAX_IMAGES} images`)
      else if (newCount + accepted.length >= MAX_NEW_IMAGES) rejected.push(`${file.name}: upload at most ${MAX_NEW_IMAGES} new images at a time`)
      else accepted.push({ kind: "file", file, preview: URL.createObjectURL(file) })
    }

    if (accepted.length) {
      setImages((prev) => [...prev, ...accepted])
      setErrors((prev) => ({ ...prev, images: "" }))
    }
    if (rejected.length) setErrors((prev) => ({ ...prev, images: rejected.join(" · ") }))
  }

  const removeImage = (index: number) =>
    setImages((prev) => {
      const item = prev[index]
      if (item.kind === "file") URL.revokeObjectURL(item.preview)
      return prev.filter((_, i) => i !== index)
    })

  const makeCover = (index: number) => setImages((prev) => [prev[index], ...prev.filter((_, i) => i !== index)])

  const handleVideo = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith("video/")) return setErrors((p) => ({ ...p, video: "Please choose a video file (MP4 or WebM)" }))
    if (file.size > MAX_FILE_MB * 1024 * 1024) return setErrors((p) => ({ ...p, video: `Video must be under ${MAX_FILE_MB} MB` }))
    setErrors((p) => ({ ...p, video: "" }))
    setVideoFile(file)
  }

  // ----- validation & submit -----
  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = "Product name is required"
    if (!form.category.trim()) e.category = "Choose a category"
    if (!form.type.trim()) e.type = "Enter the product type"
    const price = Number(form.price)
    if (!form.price || Number.isNaN(price) || price <= 0) e.price = "Enter a price greater than 0"
    if (form.durationYears && (Number.isNaN(Number(form.durationYears)) || Number(form.durationYears) < 0))
      e.durationYears = "Enter a number of years (0 or more)"
    if (form.description.trim().length < 20) e.description = "Write at least 20 characters"
    if (images.length === 0) e.images = "Add at least one product image"
    if (form.seoTitle.length > 70) e.seoTitle = "Keep the SEO title under 70 characters"
    if (form.seoDescription.length > 170) e.seoDescription = "Keep the SEO description under 170 characters"
    return e
  }

  const showErrors = (e: Record<string, string>) => {
    setErrors(e)
    const seoOnly = Object.keys(e).every((k) => k.startsWith("seo"))
    setTab(seoOnly ? "seo" : "details")
    setTimeout(() => firstErrorRef.current?.scrollTo({ top: 0, behavior: "smooth" }), 0)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitError(null)

    const e = validate()
    if (Object.values(e).some(Boolean)) {
      showErrors(e)
      setSubmitError("Please fix the highlighted fields.")
      return
    }

    const data = new FormData()
    if (!isEdit && form.id.trim()) data.append("id", form.id.trim())
    data.append("name", form.name.trim())
    data.append("brand", form.brand.trim())
    data.append("category", form.category.trim())
    data.append("type", form.type.trim())
    data.append("packSize", form.packSize.trim())
    data.append("price", String(Number(form.price)))
    data.append("inStock", String(form.inStock))
    data.append("featured", String(form.featured))
    data.append("coverage", form.coverage.trim())
    form.applications.forEach((a) => data.append("application", a))
    data.append("waterproofingRating", form.waterproofingRating)
    data.append("durationYears", form.durationYears.trim() || "0")
    data.append("description", form.description.trim())
    form.details.map((d) => d.trim()).filter(Boolean).forEach((d) => data.append("details", d))
    form.applicationInstructions.map((s) => s.trim()).filter(Boolean).forEach((s) => data.append("applicationInstructions", s))
    data.append("seoTitle", form.seoTitle.trim())
    data.append("seoDescription", form.seoDescription.trim())
    data.append("seoKeywords", form.seoKeywords.trim())

    // imageOrder tells the server the final order: kept URLs as-is, new uploads as "new:<n>".
    let newIndex = 0
    const order = images.map((img) => (img.kind === "url" ? img.url : `new:${newIndex++}`))
    images.forEach((img) => img.kind === "url" && data.append("existingImages", img.url))
    images.forEach((img) => img.kind === "file" && data.append("images", img.file))
    data.append("imageOrder", JSON.stringify(order))
    if (videoFile) data.append("video", videoFile)
    else if (existingVideo) data.append("videoUrl", existingVideo)
    else if (product?.video) data.append("removeVideo", "true")

    setSaving(true)
    try {
      const saved = isEdit
        ? await productService.updateProduct(product!._id || product!.id, data)
        : await productService.createProduct(data)
      onSaved(saved, !isEdit)
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        showErrors(err.fieldErrors)
      }
      setSubmitError(err instanceof Error ? err.message : "Could not save the product")
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (saving) return
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return
    onCancel()
  }

  const errorCount = Object.values(errors).filter(Boolean).length
  const seoTitlePreview = form.seoTitle || `${form.name || "Product name"} | Trinity Waterproofing`
  const seoDescPreview = form.seoDescription || form.description.slice(0, 155) || "Product description…"

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-lg shadow-xl w-full max-w-4xl my-4 flex flex-col"
        style={{ maxHeight: "calc(100vh - 2rem)" }}
      >
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 id="product-form-title" className="text-xl font-bold text-gray-900">
              {isEdit ? "Edit product" : "Add new product"}
            </h2>
            {isEdit && <p className="text-xs text-gray-500 mt-0.5">Product code {product!.id}</p>}
          </div>
          <button type="button" onClick={handleCancel} disabled={saving} className="text-gray-500 hover:text-gray-700" aria-label="Close">
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex-shrink-0 flex gap-2 border-b border-gray-200 px-6">
          {(["details", "seo"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-3 px-3 text-sm font-medium border-b-2 -mb-px ${
                tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t === "details" ? "Product details" : "Search engine (SEO)"}
            </button>
          ))}
        </div>

        {/* Body */}
        <div ref={firstErrorRef} className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {submitError && (
            <div role="alert" className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700 flex gap-2">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <div>
                {submitError}
                {errorCount > 0 && <span className="block text-xs mt-0.5">{errorCount} field(s) need attention.</span>}
              </div>
            </div>
          )}

          {tab === "details" ? (
            <>
              <Section title="Basic information">
                <Field label="Product name" required error={errors.name} htmlFor="pf-name">
                  <input
                    id="pf-name"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="e.g. MAX SBR Latex (for repair & waterproofing coating) 5 kg"
                    className={inputClass(errors.name)}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Category" required error={errors.category} htmlFor="pf-category">
                    <select id="pf-category" value={form.category} onChange={(e) => set("category", e.target.value)} className={inputClass(errors.category)}>
                      <option value="">Select a category</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Product type" required error={errors.type} hint="Pick a suggestion or type your own" htmlFor="pf-type">
                    <input
                      id="pf-type"
                      list="pf-type-options"
                      value={form.type}
                      onChange={(e) => set("type", e.target.value)}
                      placeholder="e.g. Sheet Membrane"
                      className={inputClass(errors.type)}
                    />
                    <datalist id="pf-type-options">
                      {types.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </Field>

                  <Field label="Brand" htmlFor="pf-brand">
                    <input
                      id="pf-brand"
                      list="pf-brand-options"
                      value={form.brand}
                      onChange={(e) => set("brand", e.target.value)}
                      className={inputClass()}
                    />
                    <datalist id="pf-brand-options">
                      {brands.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </Field>

                  <Field label="Pack size" hint="e.g. 1 kg, 20 kg, 1 m × 50 m roll" htmlFor="pf-pack">
                    <input id="pf-pack" value={form.packSize} onChange={(e) => set("packSize", e.target.value)} className={inputClass()} />
                  </Field>

                  {!isEdit && (
                    <Field label="Product code" hint="Leave empty to generate one automatically" error={errors.id} htmlFor="pf-id">
                      <input
                        id="pf-id"
                        value={form.id}
                        onChange={(e) => set("id", e.target.value.replace(/\s+/g, "-"))}
                        placeholder="e.g. TW-0012"
                        className={inputClass(errors.id)}
                      />
                    </Field>
                  )}
                </div>
              </Section>

              <Section title="Price & availability">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  <Field label="Price (Rs)" required error={errors.price} htmlFor="pf-price">
                    <input
                      id="pf-price"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => set("price", e.target.value)}
                      placeholder="0"
                      className={inputClass(errors.price)}
                    />
                  </Field>

                  <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-md cursor-pointer hover:bg-gray-50 sm:mt-6">
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) => set("inStock", e.target.checked)}
                      className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded"
                    />
                    <span>
                      <span className="block text-sm font-medium text-gray-800">In stock</span>
                      <span className="block text-xs text-gray-500">Customers can add it to their cart</span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-md cursor-pointer hover:bg-gray-50 sm:mt-6">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => set("featured", e.target.checked)}
                      className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded"
                    />
                    <span>
                      <span className="block text-sm font-medium text-gray-800">Featured</span>
                      <span className="block text-xs text-gray-500">Shown first on the home page</span>
                    </span>
                  </label>
                </div>
              </Section>

              <Section title="Technical specifications" description="Optional. Fields left empty are hidden on the website.">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Coverage" hint="e.g. 50 m² per roll, 1.5 kg/m²" htmlFor="pf-coverage">
                    <input id="pf-coverage" value={form.coverage} onChange={(e) => set("coverage", e.target.value)} className={inputClass()} />
                  </Field>
                  <Field label="Waterproofing grade" htmlFor="pf-grade">
                    <select id="pf-grade" value={form.waterproofingRating} onChange={(e) => set("waterproofingRating", e.target.value)} className={inputClass()}>
                      {GRADES.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Durability / warranty (years)" error={errors.durationYears} htmlFor="pf-years">
                    <input
                      id="pf-years"
                      type="number"
                      min="0"
                      value={form.durationYears}
                      onChange={(e) => set("durationYears", e.target.value)}
                      placeholder="e.g. 10"
                      className={inputClass(errors.durationYears)}
                    />
                  </Field>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Where it is used</p>
                  <div className="flex flex-wrap gap-2">
                    {applicationOptions.map((a) => {
                      const on = form.applications.includes(a)
                      return (
                        <button
                          type="button"
                          key={a}
                          onClick={() => toggleApplication(a)}
                          aria-pressed={on}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                            on ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-gray-300 text-gray-700 hover:border-blue-400"
                          }`}
                        >
                          {a}
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex gap-2 mt-3 max-w-sm">
                    <input
                      value={customApplication}
                      onChange={(e) => setCustomApplication(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addCustomApplication()
                        }
                      }}
                      placeholder="Add another area"
                      className={inputClass()}
                    />
                    <button type="button" onClick={addCustomApplication} className="px-3 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-50">
                      Add
                    </button>
                  </div>
                </div>
              </Section>

              <Section title="Description">
                <Field
                  label="Product description"
                  required
                  error={errors.description}
                  hint={`${form.description.trim().length} characters. Aim for 150 or more.`}
                  htmlFor="pf-desc"
                >
                  <textarea
                    id="pf-desc"
                    rows={5}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="What the product is, what it protects against and where it should be used."
                    className={inputClass(errors.description)}
                  />
                </Field>

                {(
                  [
                    { key: "details", label: "Key features", placeholder: "e.g. Weather-resistant: protects against UV and extreme temperatures", add: "Add feature" },
                    { key: "applicationInstructions", label: "How to apply (steps)", placeholder: "e.g. Clean the surface and remove loose material", add: "Add step" },
                  ] as const
                ).map(({ key, label, placeholder, add }) => (
                  <div key={key}>
                    <p className="text-sm font-medium text-gray-700 mb-2">{label}</p>
                    <div className="space-y-2">
                      {form[key].map((value, index) => (
                        <div key={index} className="flex gap-2 items-center">
                          <span className="w-6 text-xs text-gray-400 text-right flex-shrink-0">{index + 1}.</span>
                          <input
                            value={value}
                            onChange={(e) => updateList(key, index, e.target.value)}
                            placeholder={index === 0 ? placeholder : ""}
                            className={inputClass()}
                          />
                          <div className="flex flex-shrink-0">
                            <button type="button" onClick={() => moveListItem(key, index, -1)} disabled={index === 0} className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30" aria-label="Move up">
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveListItem(key, index, 1)}
                              disabled={index === form[key].length - 1}
                              className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30"
                              aria-label="Move down"
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button type="button" onClick={() => removeListItem(key, index)} className="p-1.5 text-red-500 hover:text-red-700" aria-label="Remove">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => addListItem(key)} className="mt-2 ml-8 flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700">
                      <Plus size={15} /> {add}
                    </button>
                  </div>
                ))}
              </Section>

              <Section title="Images & video" description={`Up to ${MAX_IMAGES} images (JPG, PNG, GIF or WebP, under ${MAX_FILE_MB} MB each). The first image is the cover.`}>
                {images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {images.map((img, index) => (
                      <div key={img.kind === "url" ? img.url : img.preview} className="relative group">
                        <img
                          src={img.kind === "url" ? img.url : img.preview}
                          alt={`Product image ${index + 1}`}
                          className={`w-full aspect-square object-cover rounded-md border-2 ${index === 0 ? "border-blue-500" : "border-gray-200"}`}
                        />
                        {index === 0 ? (
                          <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded">Cover</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makeCover(index)}
                            className="absolute bottom-1 left-1 bg-white/90 text-gray-700 text-[10px] px-1.5 py-0.5 rounded flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus:opacity-100"
                          >
                            <Star size={10} /> Make cover
                          </button>
                        )}
                        {img.kind === "file" && (
                          <span className="absolute top-1 left-1 bg-green-600 text-white text-[10px] px-1.5 py-0.5 rounded">New</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          aria-label={`Remove image ${index + 1}`}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {images.length < MAX_IMAGES && (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOver(true)
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setDragOver(false)
                      addImageFiles(e.dataTransfer.files)
                    }}
                    className={`flex flex-col items-center justify-center border-2 border-dashed rounded-md p-6 text-center cursor-pointer transition-colors ${
                      errors.images ? "border-red-400 bg-red-50" : dragOver ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-blue-500"
                    }`}
                  >
                    <ImageIcon size={26} className="text-gray-400 mb-2" />
                    <span className="text-sm text-gray-700">Drag images here or click to choose</span>
                    <span className="text-xs text-gray-500 mt-1">{MAX_IMAGES - images.length} more allowed</span>
                    <input
                      type="file"
                      multiple
                      accept={IMAGE_TYPES.join(",")}
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) addImageFiles(e.target.files)
                        e.target.value = ""
                      }}
                    />
                  </label>
                )}
                {errors.images && (
                  <p className="text-xs text-red-600 flex items-start gap-1">
                    <AlertCircle size={12} className="mt-0.5 flex-shrink-0" /> {errors.images}
                  </p>
                )}

                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Product video (optional)</p>
                  {videoFile || existingVideo ? (
                    <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <span className="flex items-center gap-2 text-sm text-blue-800 truncate">
                        <Video size={16} /> {videoFile ? videoFile.name : "Current video"}
                        {!videoFile && (
                          <a href={existingVideo} target="_blank" rel="noreferrer" className="underline text-xs">
                            view
                          </a>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoFile(null)
                          setExistingVideo("")
                        }}
                        className="text-red-500 hover:text-red-700 text-sm flex items-center gap-1"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 border-2 border-dashed border-gray-300 rounded-md p-3 cursor-pointer hover:border-blue-500 text-sm text-gray-600">
                      <Upload size={16} /> Choose a video (MP4 or WebM, under {MAX_FILE_MB} MB)
                      <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => handleVideo(e.target.files?.[0])} />
                    </label>
                  )}
                  {errors.video && <p className="mt-1 text-xs text-red-600">{errors.video}</p>}
                </div>
              </Section>
            </>
          ) : (
            <Section title="Search engine listing" description="Leave empty to use the product name and description automatically.">
              <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
                <p className="text-xs text-gray-500 mb-1">Preview</p>
                <p className="text-[#1a0dab] text-lg leading-snug truncate">{seoTitlePreview}</p>
                <p className="text-[#006621] text-xs">trinitywaterproofing.com.np › product › {product?.id || form.id || "…"}</p>
                <p className="text-sm text-gray-600 line-clamp-2">{seoDescPreview}</p>
              </div>

              <Field label="SEO title" error={errors.seoTitle} hint={`${form.seoTitle.length}/60 characters recommended`} htmlFor="pf-seo-title">
                <input id="pf-seo-title" value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} className={inputClass(errors.seoTitle)} />
              </Field>
              <Field label="SEO description" error={errors.seoDescription} hint={`${form.seoDescription.length}/160 characters recommended`} htmlFor="pf-seo-desc">
                <textarea id="pf-seo-desc" rows={3} value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={inputClass(errors.seoDescription)} />
              </Field>
              <Field label="Keywords" hint="Comma separated, e.g. terrace waterproofing, SBR latex" htmlFor="pf-seo-kw">
                <input id="pf-seo-kw" value={form.seoKeywords} onChange={(e) => set("seoKeywords", e.target.value)} className={inputClass()} />
              </Field>
            </Section>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <div className="flex items-center gap-3">
            {isDirty && !saving && <span className="hidden sm:inline text-xs text-gray-500">Unsaved changes</span>}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create product"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ProductForm
