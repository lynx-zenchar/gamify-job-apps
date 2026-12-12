export function rankSeal(rank: string) {
  // Rank labels end with a Roman division or a star count.
  const tier = rank.trim().replace(/\s+(?:IV|V|I{1,3}|\d+\s*★)$/, '')
  return '/Ranks/' + tier.replaceAll(' ', '_') + '.png'
}

