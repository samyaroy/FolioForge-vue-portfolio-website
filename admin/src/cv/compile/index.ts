import { browserEngine } from './browserEngine.ts'
import type { CvCompiler } from './compiler.ts'
import { localPdflatex } from './localPdflatex.ts'

export const cvCompiler: CvCompiler = import.meta.env.DEV ? localPdflatex : browserEngine
