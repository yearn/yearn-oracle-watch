import { BaseDataSource } from './BaseDataSource'

// yearn-prices uses chain names in its `chain:address` coin keys.
const YEARN_PRICES_CHAIN_NAMES: Readonly<Record<number, string>> = {
  1: 'ethereum',
  10: 'optimism',
  100: 'gnosis',
  137: 'polygon',
  146: 'sonic',
  250: 'fantom',
  8453: 'base',
  42161: 'arbitrum',
  80094: 'berachain',
  747474: 'katana',
}

type TSpotPriceResponse = {
  coins?: Record<string, { prices?: { price?: number }[] }>
}

export const getYearnPricesCoinKey = (chainId: number, address: string): string | null => {
  const chainName = YEARN_PRICES_CHAIN_NAMES[chainId]
  return chainName ? `${chainName}:${address.toLowerCase()}` : null
}

/**
 * Spot USD prices from yearn.fi's public, CORS-open proxy to yearn-prices
 * (`GET /api/prices/spot?coins=["chain:address"]`).
 */
export class YearnPricesDataSource extends BaseDataSource {
  getEndpoint(_chainId?: number): string {
    return this.config.endpoints.prices
  }

  // REST only, so skip the GraphQL client setup.
  protected async setupGraphQLClient(): Promise<void> {}
  protected async onInitialize(): Promise<void> {}
  protected async onDispose(): Promise<void> {}

  /**
   * Get the USD spot price of a token. Returns null when no price is available.
   */
  public async getPrice(chainId: number, address: string): Promise<number | null> {
    const coinKey = getYearnPricesCoinKey(chainId, address)
    if (!coinKey) return null

    return this.queryClient.fetchQuery({
      queryKey: ['yearnPrices', 'spot', coinKey],
      queryFn: async (): Promise<number | null> => {
        const url = `${this.getEndpoint()}?coins=${encodeURIComponent(JSON.stringify([coinKey]))}`
        const response = await fetch(url)

        if (!response.ok) {
          throw new Error(`API error: ${response.statusText}`)
        }

        const data = (await response.json()) as TSpotPriceResponse
        const price = data.coins?.[coinKey]?.prices?.find((point) => (point.price ?? 0) > 0)?.price
        return typeof price === 'number' && Number.isFinite(price) ? price : null
      },
      ...this.context.config.defaultCacheOptions,
    }) as Promise<number | null>
  }
}
