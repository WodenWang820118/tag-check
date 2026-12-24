import {
  AnalyticsEventTracker,
  ProcessedAnalyticsEvent
} from '../../../models/analytics-event-tracker.model';

export class LoginEventTracker implements AnalyticsEventTracker<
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
