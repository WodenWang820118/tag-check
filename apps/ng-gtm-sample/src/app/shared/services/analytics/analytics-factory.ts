import { AnalyticsEventTracker } from '../../models/analytics-event-tracker.model';
import { AddToCartEventTracker } from './analytics-events/add-to-cart';
import { AddPaymentInfoEventTracker } from './analytics-events/add-payment-info';
import { AddShippingInfoEventTracker } from './analytics-events/add-shipping-info';
import { LoginEventTracker } from './analytics-events/login';
import { PurchaseEventTracker } from './analytics-events/purchase';
import { RefundEventTracker } from './analytics-events/refund';
import { RemoveFromCartEventTracker } from './analytics-events/remove-from-cart';
import { SelectPromotionEventTracker } from './analytics-events/select-promotion';
import { ViewCartEventTracker } from './analytics-events/view-cart';
import { ViewItemEventTracker } from './analytics-events/view-item';
import { ViewPromotionEventTracker } from './analytics-events/view-promotion';
import { ViewItemListEventTracker } from './analytics-events/view-item-list';
import { PageViewEventTracker } from './analytics-events/page-view';
import { SelectItemEventTracker } from './analytics-events/select-item';
import { BeginCheckoutEventTracker } from './analytics-events/begin-checkout';
import { SearchEventTracker } from './analytics-events/search';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsEventTrackerFactory {
  public createEvent(eventName: string): AnalyticsEventTracker {
    switch (eventName) {
      case 'add_to_cart':
        return new AddToCartEventTracker();
      case 'remove_from_cart':
        return new RemoveFromCartEventTracker();
      case 'view_promotion':
        return new ViewPromotionEventTracker();
      case 'select_promotion':
        return new SelectPromotionEventTracker();
      case 'view_item_list':
        return new ViewItemListEventTracker();
      case 'view_item':
        return new ViewItemEventTracker();
      case 'view_cart':
        return new ViewCartEventTracker();
      case 'add_shipping_info':
        return new AddShippingInfoEventTracker();
      case 'add_payment_info':
        return new AddPaymentInfoEventTracker();
      case 'purchase':
        return new PurchaseEventTracker();
      case 'refund':
        return new RefundEventTracker();
      case 'login':
        return new LoginEventTracker();
      case 'page_view':
        return new PageViewEventTracker();
      case 'select_item':
        return new SelectItemEventTracker();
      case 'begin_checkout':
        return new BeginCheckoutEventTracker();
      case 'search':
        return new SearchEventTracker();
      default:
        throw new Error('Invalid event type');
    }
  }
}
