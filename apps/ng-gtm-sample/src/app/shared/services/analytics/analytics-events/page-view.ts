import {
  AnalyticsEventTracker,
  ProcessedAnalyticsEvent
} from '../../../models/analytics-event-tracker.model';

export class PageViewEventTracker implements AnalyticsEventTracker<
  Record<string, unknown>
> {
  getProcessedData(
    rawEventData: Record<string, unknown>
  ): ProcessedAnalyticsEvent {
    return {
      eventData: rawEventData
    };
  }
}
