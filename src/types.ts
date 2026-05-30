/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HistoryItem {
  id: string;
  equation: string;
  result: string;
  timestamp: string;
}

export type OperatorType = '+' | '-' | '×' | '÷' | null;
