export interface CheckoutPaymentState {
  amountXaf: number;
  email: string;
}

export function getCheckoutPaymentState(value: unknown): CheckoutPaymentState | undefined {
  if (!value || typeof value !== 'object') return undefined;

  const state = value as Record<string, unknown>;
  if (
    typeof state.amountXaf !== 'number' ||
    !Number.isFinite(state.amountXaf) ||
    state.amountXaf <= 0 ||
    typeof state.email !== 'string'
  ) {
    return undefined;
  }

  return { amountXaf: state.amountXaf, email: state.email };
}
