'use client';
import { createContext, useContext } from 'react';

export interface ProtocolTreeStateContextValue {
  state: Record<string, unknown>;
  setStateValue: (path: string, next: unknown) => void;
}

export const ProtocolTreeStateContext =
  createContext<ProtocolTreeStateContextValue | null>(null);

export function useProtocolTreeState() {
  return useContext(ProtocolTreeStateContext);
}
