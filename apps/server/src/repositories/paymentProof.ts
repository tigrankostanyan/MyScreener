import crypto from 'crypto';
import { PaymentProof as PaymentProofModel } from '../models/index.js';
import type { PaymentProof, ReceiptStatus, SubscriptionPlanId } from '../types/index.js';

function toPaymentProof(p: any): PaymentProof {
  return {
    id: p.id,
    userId: p.userId,
    plan: p.plan as any,
    interval: (p.interval as 'monthly' | 'yearly') || 'monthly',
    amountUsd: Number(p.amountUsd),
    currency: (p.currency as string) || 'USD',
    imageData: p.imageData,
    mimeType: p.mimeType,
    note: (p.note as string) || undefined,
    status: (p.status as ReceiptStatus) || 'pending',
    reviewedBy: (p.reviewedBy as string) || undefined,
    reviewedAt: p.reviewedAt ? Number(p.reviewedAt) : undefined,
    createdAt: Number(p.createdAt),
  };
}

export const paymentProofRepo = {
  async create(data: {
    userId: string;
    plan: SubscriptionPlanId;
    interval: 'monthly' | 'yearly';
    amountUsd: number;
    currency?: string;
    imageData: string;
    mimeType: string;
    note?: string;
  }): Promise<PaymentProof> {
    const id = `proof_${crypto.randomUUID().substring(0, 12)}`;
    const created = await PaymentProofModel.create({
      id,
      userId: data.userId,
      plan: data.plan,
      interval: data.interval,
      amountUsd: data.amountUsd,
      currency: data.currency || 'USD',
      imageData: data.imageData,
      mimeType: data.mimeType,
      note: data.note || null,
      status: 'pending',
      createdAt: Date.now(),
    } as any);
    return toPaymentProof(created);
  },

  async findByUser(userId: string, limit = 10): Promise<PaymentProof[]> {
    const proofs = await PaymentProofModel.findAll({
      where: { userId },
      order: [['created_at', 'DESC']],
      limit,
    });
    return proofs.map(toPaymentProof);
  },

  async findAll(limit = 200): Promise<PaymentProof[]> {
    const proofs = await PaymentProofModel.findAll({
      order: [['created_at', 'DESC']],
      limit,
    });
    return proofs.map(toPaymentProof);
  },

  async findById(id: string): Promise<PaymentProof | null> {
    const proof = await PaymentProofModel.findByPk(id);
    return proof ? toPaymentProof(proof) : null;
  },

  async updateStatus(
    id: string,
    status: 'pending' | 'approved' | 'rejected',
    reviewedBy?: string,
    expectedStatus?: 'pending' | 'approved' | 'rejected',
  ): Promise<PaymentProof | null> {
    const where: any = { id };
    if (expectedStatus) where.status = expectedStatus;
    const [affectedCount] = await PaymentProofModel.update(
      { status, reviewedBy: reviewedBy || null, reviewedAt: Date.now() },
      { where },
    );
    if (!affectedCount) return null;
    return this.findById(id);
  },
};

export default paymentProofRepo;
