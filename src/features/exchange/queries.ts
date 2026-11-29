import { queryOptions } from '@tanstack/react-query';
import { getRates } from './exchange.functions';
export const ratesQuery = queryOptions({ queryKey: ['exchange-rates'], queryFn: () => getRates(), staleTime: 55000, refetchInterval: 60000, retry: 1 });
