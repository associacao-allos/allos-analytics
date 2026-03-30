import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-5 sm:py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  )
}
