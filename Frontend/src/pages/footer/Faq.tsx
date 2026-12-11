"use client"

import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, ChevronDown, HelpCircle, X } from "lucide-react"
import SEOHelmet from "../../components/seo/SEOHelmet"
import { useSEOData } from "../../hooks/useSEOData"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../components/ui/accordion"

const FAQS = [
  {
    question: "Which waterproofing product is right for my roof or terrace?",
    answer:
      "For large flat roofs and terraces, a sheet membrane such as our PP/PE waterproofing membrane gives a continuous barrier. For smaller areas, repairs or surfaces with many joints, a cementitious coating made with SBR latex is easier to apply. Call us on +977 985-1042257 with the area and condition of the surface and we will recommend a system.",
    category: "Choosing products",
  },
  {
    question: "How do I stop an active leak in a basement or water tank?",
    answer:
      "Use a quick-set leak plug (Instant Plug) to stop the running water first: open up the crack, press the mixed plug into it and hold it until it sets. Once the leak has stopped, cover the area with a waterproof coating so it stays dry.",
    category: "Choosing products",
  },
  {
    question: "What is SBR latex used for?",
    answer:
      "SBR latex is a polymer added to cement or mortar. It improves bonding, flexibility and water resistance, so it is used for waterproof coatings on terraces, balconies, bathrooms and basements and for repair mortars. Choose the pack size (1, 5, 10 or 20 kg) to suit the area.",
    category: "Products",
  },
  {
    question: "How much product do I need?",
    answer:
      "Coverage is listed on each product page where it is known, for example 50 m² per membrane roll. Coatings depend on the number of coats and the surface. Measure the area in square metres and contact us for an exact quantity.",
    category: "Products",
  },
  {
    question: "How should the surface be prepared before applying?",
    answer:
      "Almost every product needs a clean, sound surface: remove dust, oil, grease and loose material, repair cracks, and for cement-based coatings dampen the surface without leaving standing water. The step-by-step instructions are on each product page.",
    category: "Application",
  },
  {
    question: "Do you provide waterproofing application services?",
    answer:
      "Yes. Besides supplying products, our team carries out waterproofing work for homes and commercial buildings. See our Services page or contact us to arrange a site visit.",
    category: "Services",
  },
  {
    question: "How do I place an order and how is it delivered?",
    answer:
      "Add products to your cart and check out with your delivery address. Delivery charges and times are explained in our Shipping Policy, and we contact you to confirm the order before dispatch.",
    category: "Orders",
  },
  {
    question: "Can I return a product?",
    answer:
      "Please contact us at info@trinitywaterproofing.com.np or +977 985-1042257 as soon as possible if there is a problem with your order. Unopened products in their original packaging are easier to exchange.",
    category: "Orders",
  },
]

const FAQPage = () => {
  const { seoData } = useSEOData("/faq")
  const [searchQuery, setSearchQuery] = useState("")


  const filteredFaqs = useMemo(() => {
    const q = searchQuery.toLowerCase()
    return FAQS.filter(
      (faq) => faq.question.toLowerCase().includes(q) || faq.answer.toLowerCase().includes(q) || faq.category.toLowerCase().includes(q),
    )
  }, [searchQuery])

  const defaultSEO = {
    title: "FAQ - Frequently Asked Questions | Trinity Waterproofing",
    description: "Answers to common questions about waterproofing products, application, orders and delivery.",
    keywords: ["FAQ", "waterproofing questions", "waterproofing products Nepal", "Trinity Waterproofing support"],
    ogImage: "/images/faq-hero.jpg",
  }

  const currentSEO = seoData || defaultSEO

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-indigo-900 to-purple-900 text-ivory pt-24">
      <SEOHelmet
        title={currentSEO.title}
        description={currentSEO.description}
        keywords={currentSEO.keywords}
        image={currentSEO.ogImage}
        type="website"
        structuredData={seoData?.structuredData}
        url="https://www.trinitywaterproofing.com.np/faq"
      />

      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative py-20 text-center overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-gold/10 to-yellow-300/10 animate-pulse" />
        <div className="container-custom relative z-10">
          <h1 className="text-6xl md:text-8xl font-serif mb-6 bg-gradient-to-r from-gold via-yellow-300 to-gold bg-clip-text text-transparent">
            Frequently Asked Questions
          </h1>
          <p className="text-xl md:text-2xl text-ivory/80 max-w-3xl mx-auto mb-10">
            Answers to common questions about our waterproofing products, how to apply them, and your orders.
          </p>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="relative max-w-xl mx-auto"
          >
            <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 text-gold/60 w-6 h-6" />
            <input
              type="text"
              placeholder="Search for answers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-14 pr-6 py-4 bg-white/10 border border-gold/30 rounded-full text-ivory placeholder-ivory/50 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-all duration-300 text-lg"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-5 top-1/2 transform -translate-y-1/2 text-ivory/60 hover:text-gold transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* FAQ Content */}
      <div className="container-custom py-16">
        {filteredFaqs.length > 0 ? (
          <Accordion type="single" collapsible className="w-full max-w-4xl mx-auto">
            <AnimatePresence>
              {filteredFaqs.map((faq, index) => (
                <motion.div
                  key={faq.question}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="mb-4 rounded-lg overflow-hidden border border-gold/20 bg-navy/50 backdrop-blur-sm"
                >
                  <AccordionItem value={`item-${index}`} className="border-b border-gold/10 last:border-b-0">
                    <AccordionTrigger className="flex justify-between items-center p-6 text-left text-xl font-semibold text-gold hover:text-yellow-300 transition-colors">
                      {faq.question}
                      <ChevronDown className="h-6 w-6 shrink-0 transition-transform duration-200" />
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6 text-lg text-ivory/80 leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </AnimatePresence>
          </Accordion>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-20">
            <HelpCircle className="w-16 h-16 text-gold mx-auto mb-6" />
            <h3 className="text-3xl font-serif text-gold mb-4">No results found</h3>
            <p className="text-ivory/70 max-w-md mx-auto mb-10">
              We couldn't find any FAQs matching your search. Please try a different query or contact our support team.
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-8 bg-gradient-to-r from-gold to-yellow-400 text-navy px-8 py-3 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all duration-300 transform hover:scale-105"
            >
              Clear Search
            </button>
          </motion.div>
        )}
      </div>

      {/* Call to Action */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        className="py-20 text-center bg-gradient-to-r from-gold/5 to-yellow-50/5"
      >
        <div className="container-custom">
          <h2 className="text-4xl font-serif text-gold mb-6">Still Have Questions?</h2>
          <p className="text-xl text-ivory/80 max-w-2xl mx-auto mb-10">
            Our dedicated support team is here to help you. Reach out to us for personalized assistance.
          </p>
          <a
            href="/contact"
            className="bg-gradient-to-r from-gold to-yellow-400 text-navy px-10 py-4 rounded-full font-semibold hover:from-yellow-400 hover:to-gold transition-all duration-300 transform hover:scale-105 shadow-lg"
          >
            Contact Support
          </a>
        </div>
      </motion.div>
    </div>
  )
}

export default FAQPage
