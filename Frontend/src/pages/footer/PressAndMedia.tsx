import { motion } from "framer-motion"
import { Building2, Download, Mail, Phone, MapPin } from "lucide-react"
import SEOHelmet from "../../components/seo/SEOHelmet"
import { useSEOData } from "../../hooks/useSEOData"
import { COMPANY } from "../../config/index"

const LOGO_URL = "https://res.cloudinary.com/dihev9qxc/image/upload/f_auto,q_auto,c_limit,w_1600/v1767254272/logo_vfmrxy.png"

const facts = [
  { label: "Company", value: "Trinity Waterproofing" },
  { label: "Based in", value: "Maharajgunj, Kathmandu, Nepal" },
  { label: "What we do", value: "Waterproofing products and application services for homes and commercial buildings" },
  {
    label: "Product range",
    value: "Waterproofing membranes and coatings, SBR latex and bonding agents, leak plugs, concrete admixtures and repair products",
  },
  { label: "Website", value: "trinitywaterproofing.com.np" },
]

const PressMediaPage = () => {
  const { seoData } = useSEOData("/press")

  const defaultSEO = {
    title: "Press & Media - Trinity Waterproofing",
    description: "Company information, logo and media contact for Trinity Waterproofing.",
    keywords: ["press", "media", "Trinity Waterproofing", "media contact"],
    ogImage: "/images/press-hero.jpg",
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
        url="https://www.trinitywaterproofing.com.np/press"
      />

      <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="py-20 text-center">
        <div className="container-custom">
          <h1 className="text-5xl md:text-7xl font-serif mb-6 bg-gradient-to-r from-gold via-yellow-300 to-gold bg-clip-text text-transparent">
            Press &amp; Media
          </h1>
          <p className="text-xl md:text-2xl text-ivory/80 max-w-3xl mx-auto">
            Company information, brand assets and contact details for journalists and partners.
          </p>
        </div>
      </motion.div>

      <div className="container-custom pb-16 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 bg-navy/50 rounded-2xl p-8 border border-gold/20">
          <h2 className="text-3xl font-serif text-gold mb-6 flex items-center gap-3">
            <Building2 className="w-7 h-7" /> About the company
          </h2>
          <dl className="divide-y divide-ivory/10">
            {facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-ivory/50">{fact.label}</dt>
                <dd className="col-span-2 text-ivory/90">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-navy/50 rounded-2xl p-8 border border-gold/20 text-center flex flex-col items-center">
          <h2 className="text-2xl font-serif text-gold mb-6">Logo</h2>
          <div className="bg-white rounded-xl p-6 mb-6 w-full flex items-center justify-center">
            <img src={LOGO_URL} alt="Trinity Waterproofing logo" className="max-h-24 object-contain" />
          </div>
          <a
            href={LOGO_URL}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-2 bg-gradient-to-r from-gold to-yellow-400 text-navy px-6 py-3 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all"
          >
            <Download className="w-5 h-5" /> Download logo (PNG)
          </a>
        </section>
      </div>

      <div className="py-20 text-center">
        <div className="container-custom">
          <h2 className="text-4xl font-serif text-gold mb-6">Media inquiries</h2>
          <p className="text-xl text-ivory/80 max-w-2xl mx-auto mb-8">For interviews, project features or partnership enquiries, contact us directly.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-ivory/90">
            <a href={`mailto:${COMPANY.email}`} className="inline-flex items-center gap-2 hover:text-gold">
              <Mail className="w-5 h-5 text-gold" /> {COMPANY.email}
            </a>
            <a href="tel:+9779851042257" className="inline-flex items-center gap-2 hover:text-gold">
              <Phone className="w-5 h-5 text-gold" /> {COMPANY.phone}
            </a>
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-gold" /> Maharajgunj, Kathmandu
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PressMediaPage
