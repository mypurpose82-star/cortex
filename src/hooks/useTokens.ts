import { useUserStore } from '../stores/userStore';

export function useTokens() {
  const {
    thinkTokens,
    lifetimeTokens,
    addTokens,
    spendTokens,
  } = useUserStore();

  const canAfford = (amount: number): boolean => {
    return thinkTokens >= amount;
  };

  const formatTokens = (amount: number): string => {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}K`;
    }
    return amount.toString();
  };

  return {
    thinkTokens,
    lifetimeTokens,
    addTokens,
    spendTokens,
    canAfford,
    formatTokens,
  };
}
