import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Order } from '@repo/api';

import { useOrders } from '../hooks/use-orders';

import { Card, CardContent } from '@/shared/components/ui/card';
import { Spinner } from '@/shared/components/ui/spinner';
import { Button } from '@/shared/components/ui/button';
import { OrderCard } from '../component/OrderCard';
import { OrderActionDialog } from '../component/OrderActionDialog';
import { useCancelOrder } from '../hooks/use-cancel-order';
import { usePageMeta } from '@/shared/hooks/use-page-meta';

function OrderSection({
  title,
  description,
  orders,
  emptyMessage,
  muted = false,
  showMoreLabel,
  onShowMore,
  onCancel,
  cancelPending = false,
}: {
  title: string;
  description: string;
  orders: Order[];
  emptyMessage: string;
  muted?: boolean;
  showMoreLabel?: string | undefined;
  onShowMore?: (() => void) | undefined;
  onCancel?: (orderId: string) => void;
  cancelPending?: boolean;
}) {
  return (
    <div>
      <div className="mb-4">
        <h2 className="font-heading font-medium text-xl mb-1">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <div>
        {orders.length ? (
          <div className="grid gap-4">
            {orders.map((order) => (
              <OrderCard
                key={order.order_id}
                mode="customer"
                muted={muted}
                order={{
                  id: order.order_id,
                  title: order.store_name,
                  status: order.status,
                  referenceLabel: 'Order',
                  referenceValue: order.order_id.slice(0, 8),
                  paymentMethod: order.payment_method,
                  deliveryAddress: order.delivery_address,
                  totalPrice: order.total_price,
                }}
                action={
                  (order.status === 'open' || order.status === 'accepted') && (
                    <OrderActionDialog
                      triggerLabel="Cancel"
                      title="Cancel order?"
                      description={
                        order.status === 'accepted'
                          ? 'This order has been accepted by a rider. Cancelling will notify the rider and cannot be undone.'
                          : 'This will cancel your order.'
                      }
                      confirmLabel="Cancel"
                      pendingLabel="Cancelling..."
                      triggerClassName="border-red-500 text-red-600 hover:bg-red-50"
                      isPending={cancelPending}
                      onConfirm={() => onCancel && onCancel(order.order_id)}
                    />
                  )
                }
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        )}

        {onShowMore && showMoreLabel && (
          <div className="flex justify-center pt-4">
            <Button variant="outline" onClick={onShowMore}>
              {showMoreLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function OrderListPage() {
  usePageMeta('My orders');

  const { data: orders, isPending } = useOrders();
  const cancel = useCancelOrder();
  const [activeLimit, setActiveLimit] = useState(3);
  const [historyLimit, setHistoryLimit] = useState(3);

  if (isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }
  const orderList = orders ?? [];

  const activeOrders = orderList.filter((order) =>
    ['open', 'accepted', 'picked_up'].includes(order.status),
  );

  const orderHistory = orderList.filter((order) =>
    ['delivered', 'cancelled'].includes(order.status),
  );

  const visibleActiveOrders = activeOrders.slice(0, activeLimit);
  const visibleOrderHistory = orderHistory.slice(0, historyLimit);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold text-primary-foreground">My Orders</h1>
        <p className="text-sm text-muted-foreground">
          Track active deliveries and review past orders.
        </p>
      </div>

      {activeOrders.length || orderHistory.length ? (
        <div className="grid gap-6">
          <OrderSection
            title="Active Orders"
            description="Orders currently waiting for rider acceptance or delivery completion."
            orders={visibleActiveOrders}
            emptyMessage="No active orders right now."
            onCancel={(id: string) => cancel.mutate(id)}
            cancelPending={cancel.isPending}
            showMoreLabel={
              activeOrders.length > activeLimit ? 'Show More Active Orders' : undefined
            }
            onShowMore={
              activeOrders.length > activeLimit
                ? () => setActiveLimit((limit) => limit + 3)
                : undefined
            }
          />

          <OrderSection
            title="Order History"
            description="Delivered and cancelled orders are listed here."
            orders={visibleOrderHistory}
            emptyMessage="No past orders yet."
            muted
            showMoreLabel={
              orderHistory.length > historyLimit ? 'Show More Order History' : undefined
            }
            onShowMore={
              orderHistory.length > historyLimit
                ? () => setHistoryLimit((limit) => limit + 3)
                : undefined
            }
          />
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div>
              <h2 className="font-heading text-xl font-semibold">No orders yet</h2>
              <p className="text-sm text-muted-foreground">
                Browse stores and add items to start an order.
              </p>
            </div>

            <Button asChild>
              <Link to="/stores">Browse Stores</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
