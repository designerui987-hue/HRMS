/**
 * Sensitive PII field masking for India-first statutory & banking data.
 * Never expose PAN, Aadhaar, UAN, or full bank account numbers without explicit permission.
 */

export function maskPan(pan: string | null | undefined): string | null {
  if (!pan) return null;
  if (pan.length < 4) return "••••";
  return `${pan.slice(0, 2)}••••${pan.slice(-2)}`;
}

export function maskAadhaarLast4(last4: string | null | undefined): string | null {
  if (!last4) return null;
  return `XXXX-XXXX-${last4}`;
}

export function maskBankAccount(accountNo: string | null | undefined): string | null {
  if (!accountNo) return null;
  if (accountNo.length <= 4) return "••••";
  return `••••••${accountNo.slice(-4)}`;
}

export interface SensitiveEmployeeFields {
  panNumber: string | null;
  aadhaarLast4: string | null;
  uanNumber: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  ifscCode: string | null;
  annualCtcInr: number;
}

export function applySensitiveMasking<T extends SensitiveEmployeeFields>(
  record: T,
  canReadSensitive: boolean
): T & { isSensitiveMasked: boolean } {
  if (canReadSensitive) {
    return { ...record, isSensitiveMasked: false };
  }
  return {
    ...record,
    panNumber: maskPan(record.panNumber),
    aadhaarLast4: maskAadhaarLast4(record.aadhaarLast4),
    uanNumber: record.uanNumber ? `••••${record.uanNumber.slice(-4)}` : null,
    bankAccountNo: maskBankAccount(record.bankAccountNo),
    annualCtcInr: 0,
    isSensitiveMasked: true,
  };
}
