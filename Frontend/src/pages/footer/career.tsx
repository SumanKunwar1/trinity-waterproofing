import { motion } from "framer-motion"
import { Briefcase, Users, ShieldCheck, HardHat, Mail } from "lucide-react"
import SEOHelmet from "../../components/seo/SEOHelmet"
import { useSEOData } from "../../hooks/useSEOData"
import { COMPANY } from "../../config/index"

const values = [
  {
    icon: ShieldCheck,
    title: "Work Done Right",
    description: "We take pride in waterproofing that lasts, from surface preparation to the final coat.",
  },
  {
    icon: HardHat,
    title: "Safety on Site",
    description: "Every job is planned so our team goes home safe, on roofs, in basements and on tall buildings.",
  },
  {
    icon: Users,
    title: "Teamwork",
    description: "Applicators, engineers and sales staff work together to solve each customer's problem.",
  },
  {
    icon: Briefcase,
    title: "Learn & Grow",
    description: "Hands-on experience with modern membranes, coatings and repair systems.",
  },
]

const CareersPage = () => {
  const { seoData } = useSEOData("/careers")

  const defaultSEO = {
    title: "Careers - Join Our Team | Trinity Waterproofing",
    description: "Work with Trinity Waterproofing. Send us your CV to be considered for future openings.",
    keywords: ["careers", "jobs", "Trinity Waterproofing jobs", "waterproofing jobs Nepal"],
    ogImage: "/images/careers-hero.jpg",
  }

  const currentSEO = seoData || defaultSEO
  const mailto = `mailto:${COMPANY.email}?subject=${encodeURIComponent("Job application")}`

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-navy to-charcoal text-ivory pt-24">
      <SEOHelmet
        title={currentSEO.title}
        description={currentSEO.description}
        keywords={currentSEO.keywords}
        image={currentSEO.ogImage}
        type="website"
        structuredData={seoData?.structuredData}
        url="https://www.trinitywaterproofing.com.np/careers"
      />

      <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="py-20 text-center">
        <div className="container-custom">
          <h1 className="text-5xl md:text-7xl font-serif mb-6 bg-gradient-to-r from-gold via-yellow-300 to-gold bg-clip-text text-transparent">
            Work With Us
          </h1>
          <p className="text-xl md:text-2xl text-ivory/80 max-w-3xl mx-auto">
            Help us protect homes and buildings across Nepal from water damage.
          </p>
        </div>
      </motion.div>

      <div className="container-custom py-12">
        <h2 className="text-4xl md:text-5xl font-serif text-center text-gold mb-14">Why Trinity?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {values.map((value, index) => (
            <motion.div
              key={value.title}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="bg-navy/50 rounded-2xl p-8 border border-gold/20 shadow-xl text-center"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gold/20 text-gold rounded-full mb-6 mx-auto">
                <value.icon className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-semibold text-gold mb-3">{value.title}</h3>
              <p className="text-ivory/80 leading-relaxed">{value.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="py-20 text-center">
        <div className="container-custom max-w-3xl">
          <h2 className="text-4xl font-serif text-gold mb-6">Current openings</h2>
          <p className="text-xl text-ivory/80 mb-4">There are no positions listed right now.</p>
          <p className="text-lg text-ivory/70 mb-10">
            We are always glad to hear from experienced waterproofing applicators, site supervisors, civil engineers and sales
            staff. Email your CV and tell us what kind of work you are looking for.
          </p>
          <a
            href={mailto}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-gold to-yellow-400 text-navy px-10 py-4 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all shadow-lg"
          >
            <Mail className="w-5 h-5" /> Send your CV
          </a>
        </div>
      </div>
    </div>
  )
}

export default CareersPage
