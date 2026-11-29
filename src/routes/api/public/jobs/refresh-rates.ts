import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';

export const Route = createFileRoute('/api/public/jobs/refresh-rates')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const failure = await authenticateCronRequest(request);
        if (failure) return failure;
        const { fetchRates } = await import('@/features/exchange/rates.server');
        const snapshot = await fetchRates();
        return Response.json({ success: !snapshot.stale, fetchedAt: snapshot.fetchedAt });
      },
    },
  },
});