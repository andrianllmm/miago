import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';
import { useAcceptDelivery } from '../hooks/use-accept-delivery';
import { useDeliveryOffers } from '../hooks/use-delivery-offers';
import { OrderCard } from '../../orders/component/OrderCard';
import { usePageMeta } from '@/shared/hooks/use-page-meta';

export function OffersPage() {
  usePageMeta('Available deliveries');

  const { data: offers, isPending } = useDeliveryOffers();
  const acceptDelivery = useAcceptDelivery();

  const handleAcceptDelivery = async (orderId: string) => {
    try {
      await acceptDelivery.mutateAsync(orderId);
      toast.success('Delivery accepted successfully');
    } catch (error) {
      console.error('Error accepting delivery:', error);
      toast.error('Something went wrong. Please try again.');
    }
  };

  const offerList = Array.isArray(offers) ? offers : [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold text-primary-foreground">
          Available Deliveries
        </h1>
        <p className="text-sm text-muted-foreground">
          Review open offers and claim one when you are ready to pick up.
        </p>
      </div>

      {isPending ? (
        <div className="flex min-h-[40vh] items-center justify-center rounded-4xl border bg-card">
          <Spinner className="size-5 text-primary" />
        </div>
      ) : offerList.length === 0 ? (
        <div className="rounded-4xl border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
          No open deliveries available right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {offerList.map((offer) => (
            <OrderCard
              key={offer.order_id}
              mode="rider"
              order={{
                id: offer.order_id,
                title: offer.store_name,
                status: offer.status,
                referenceLabel: 'Order',
                referenceValue: offer.order_id.slice(0, 8),
                dropoffLocation: offer.delivery_address,
                totalPrice: offer.total_price,
              }}
              action={
                <Button
                  className="w-full"
                  onClick={() => handleAcceptDelivery(offer.order_id)}
                  disabled={acceptDelivery.isPending}
                >
                  Accept delivery
                </Button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
