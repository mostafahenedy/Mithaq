import React from 'react';
import { SubscriptionTier, User } from '../types';

interface PaywallGateProps {
  user: User;
  requiredTier: 'plus' | 'vip';
  featureTitle: string;
  featureDescription: string;
  benefits: string[];
  onUpgradeClick: () => void;
  children: React.ReactNode;
}

export const PaywallGate: React.FC<PaywallGateProps> = ({
  children
}) => {
  // All digital modules are 100% free for the public.
  return <>{children}</>;
};
