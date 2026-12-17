export const CHECKOUT_CONFIG_PORT = Symbol('CHECKOUT_CONFIG_PORT');

export interface CheckoutConfigPort {
  getBaseFeeInCents(): number;
  getDeliveryFeeInCents(): number;
  getPollingAttempts(): number;
  getPollingDelayMs(): number;
}
