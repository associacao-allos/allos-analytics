import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="max-w-7xl mx-auto w-full px-6 py-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  )
}
