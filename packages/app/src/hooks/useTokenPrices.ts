import { useQuery } from '@tanstack/react-query'
import { useSdk } from '../context/Sdk'

/**
 * USD spot price of a single token, or null when unavailable.
 */
export const useTokenPrice = (chainId?: number, address?: string) => {
  const sdk = useSdk()
  return useQuery({
    queryKey: ['tokenPrice', chainId, address?.toLowerCase()],
    queryFn: () => sdk.core.prices.getPrice(chainId as number, address as string),
    enabled: Boolean(chainId && address),
    staleTime: 30_000, // 30 seconds
  })
}
