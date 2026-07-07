export type SupportStrength = "direct" | "partial" | "unsupported";

export interface EvidenceItem {
  claim: string;
  source: string;
  retrievedAt: string;
  supportStrength: SupportStrength;
}

export interface EvidenceLedger {
  taskId: string;
  items: EvidenceItem[];
}
