import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Brush, Thermometer, Package, Layers, Droplet, Search, Lightbulb, ChevronDown } from "lucide-react"
import { Link } from "react-router-dom"
import SEOHelmet from "../../components/seo/SEOHelmet"
import { useSEOData } from "../../hooks/useSEOData"

const careSteps = [
  {
    icon: Brush,
    title: "Prepare the Surface",
    description:
      "Remove dust, oil, grease, laitance and loose material. Repair cracks and holes first. Most cement-based products need the surface dampened (dark, matte, no standing water) before application.",
    tip: "Poor surface preparation is the most common reason waterproofing fails. Spend more time here than on the coating itself.",
  },
  {
    icon: Thermometer,
    title: "Mind the Weather",
    description:
      "Apply in dry weather and avoid very hot midday sun, rain or freezing conditions. Protect fresh work from rain until it has set.",
    tip: "On terraces and roofs, start early in the morning so the coating does not dry too fast in the afternoon heat.",
  },
  {
    icon: Layers,
    title: "Apply in Coats",
    description:
      "Mix exactly as directed and apply coatings in two or more thin coats, the second at right angles to the first. Overlap membrane rolls by at least 10 cm and seal every joint.",
    tip: "Pay extra attention to corners, drains, pipe openings and wall–floor joints, where most leaks start.",
  },
  {
    icon: Droplet,
    title: "Cure Properly",
    description:
      "Cement-based coatings and repairs need to stay moist while they cure, usually for at least 3 days. Do not walk on or load the area until it has hardened.",
    tip: "Cover the area with wet hessian or a plastic sheet to slow drying in hot weather.",
  },
  {
    icon: Package,
    title: "Store Products Correctly",
    description:
      "Keep products sealed in their original packaging, off the ground, in a cool, dry and shaded place. Protect liquid products such as SBR latex from freezing and direct sun.",
    tip: "Use opened packs as soon as possible and re-seal them tightly. Check the batch date before starting a large job.",
  },
  {
    icon: Search,
    title: "Inspect Every Year",
    description:
      "Check roofs, terraces and water tanks before and after the monsoon. Clear drains, look for cracks, peeling or damp patches, and repair small problems early.",
    tip: "A protective screed or tile layer over a membrane greatly extends its life on roofs that are walked on.",
  },
]

const CareGuidePage = () => {
  const { seoData } = useSEOData("/care-guide")
  const [activeTip, setActiveTip] = useState<number | null>(null)

  const defaultSEO = {
    title: "Application & Care Guide | Trinity Waterproofing",
    description:
      "How to prepare surfaces, apply, cure, store and maintain waterproofing products for long-lasting protection.",
    keywords: ["waterproofing application", "surface preparation", "waterproofing maintenance", "store waterproofing products"],
    ogImage: "/images/care-guide-hero.jpg",
  }

  const currentSEO = seoData || defaultSEO

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-navy to-charcoal text-ivory pt-24">
      <SEOHelmet
        title={currentSEO.title}
        description={currentSEO.description}
        keywords={currentSEO.keywords}
        image={currentSEO.ogImage}
        type="website"
        structuredData={seoData?.structuredData}
        url="https://www.trinitywaterproofing.com.np/care-guide"
      />

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative py-20 text-center overflow-hidden"
      >
        <div className="container-custom relative z-10">
          <h1 className="text-5xl md:text-7xl font-serif mb-6 bg-gradient-to-r from-gold via-yellow-300 to-gold bg-clip-text text-transparent">
            Application &amp; Care Guide
          </h1>
          <p className="text-xl md:text-2xl text-ivory/80 max-w-3xl mx-auto mb-10">
            Get the most out of your waterproofing: how to prepare, apply, cure, store and maintain our products.
          </p>
          <a
            href="#care-steps"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-gold to-yellow-400 text-navy px-10 py-4 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all duration-300 shadow-lg"
          >
            Read the guide <ChevronDown className="w-5 h-5" />
          </a>
        </div>
      </motion.div>

      {/* Steps */}
      <div id="care-steps" className="container-custom py-16">
        <h2 className="text-4xl md:text-5xl font-serif text-center text-gold mb-16">Essential Steps</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {careSteps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="bg-navy/50 backdrop-blur-sm rounded-2xl p-8 border border-gold/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 group"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gold/20 text-gold rounded-full mb-6 mx-auto group-hover:scale-110 transition-transform duration-300">
                <step.icon className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-semibold text-gold text-center mb-4">
                {index + 1}. {step.title}
              </h3>
              <p className="text-ivory/80 text-center leading-relaxed mb-6">{step.description}</p>
              <button
                onClick={() => setActiveTip(activeTip === index ? null : index)}
                aria-expanded={activeTip === index}
                className="flex items-center justify-center gap-2 w-full px-6 py-3 rounded-full border border-gold/50 text-gold hover:bg-gold hover:text-navy transition-all duration-300"
              >
                <Lightbulb className="w-5 h-5" />
                {activeTip === index ? "Hide tip" : "Expert tip"}
              </button>
              <AnimatePresence>
                {activeTip === index && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-4 p-4 bg-gold/10 rounded-lg text-ivory/80 text-sm border border-gold/30"
                  >
                    {step.tip}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Product-specific note */}
      <div className="container-custom pb-16">
        <div className="max-w-3xl mx-auto bg-navy/40 border border-gold/20 rounded-2xl p-8 text-ivory/80 leading-relaxed space-y-4">
          <h2 className="text-2xl font-serif text-gold">Always follow the product instructions</h2>
          <p>
            Mixing ratios, number of coats and curing times differ from product to product. Each product page in our{" "}
            <Link to="/shop" className="text-gold underline hover:text-yellow-300">
              shop
            </Link>{" "}
            lists its own step-by-step application instructions. When in doubt, ask us before you start. It is much
            cheaper than redoing the work.
          </p>
        </div>
      </div>

      {/* Call to action */}
      <div className="py-20 text-center">
        <div className="container-custom">
          <h2 className="text-4xl font-serif text-gold mb-6">Need help with your project?</h2>
          <p className="text-xl text-ivory/80 max-w-2xl mx-auto mb-10">
            Tell us about the surface and the problem. Our team can recommend products or carry out the work for you.
          </p>
          <Link
            to="/contact"
            className="bg-gradient-to-r from-gold to-yellow-400 text-navy px-10 py-4 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all duration-300 shadow-lg"
          >
            Contact our experts
          </Link>
        </div>
      </div>
    </div>
  )
}

export default CareGuidePage
