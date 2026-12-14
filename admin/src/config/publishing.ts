export const publishingTarget = {
  branch: 'V1',
  environment: 'Beta',
  portfolioOrigin: 'https://beta.example.com',
  blogOrigin: 'https://blog.example.com',
} as const

export const publishingBranchLabel = `${publishingTarget.environment} / ${publishingTarget.branch}`

/** The live portfolio's address, printed in CV headers. */
export const portfolioPublicUrl = 'https://example.com/'
