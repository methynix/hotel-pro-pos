import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Category } from '../models/Category';
import { Account } from '../models/Account';
import { toMinor, fromMinor } from '../utils/money';
import { str, objectId, searchRegex, num, dateParam, pageParams } from '../utils/listFilters';
import { sendSuccess, sendPaginated } from '../utils/response';
import { orgScope } from '../middleware/auth';
import { ledgerService, LedgerInput } from '../services/ledgerService';
import { budgetService } from '../services/budgetService';
import { parse } from '../utils/validate';
import { createTransactionSchema, updateTransactionSchema, voidTransactionSchema } from '../validators/transaction';
import { actorFrom } from '../services/auditService';

export const transactionController = {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, skip } = pageParams(req.query);
      const q = req.query;
      const filter: Record<string, unknown> = { ...orgScope(req) };
      const orgId = req.user!.organizationId!;

      const type = str(q.type);
      if (['income', 'expense', 'transfer'].includes(type)) filter.type = type;
      const status = str(q.status);
      if (['completed', 'pending', 'failed'].includes(status)) filter.status = status;
      if (str(q.hideVoided) === 'true') filter.isVoided = { $ne: true };

      const accountId = objectId(q.accountId);
      const and: Record<string, unknown>[] = [];
      if (accountId) and.push({ $or: [{ accountId }, { fromAccountId: accountId }, { toAccountId: accountId }] });

      const from = dateParam(q.dateFrom);
      const to = dateParam(q.dateTo, true);
      if (from || to) filter.transactionDate = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };

      const min = num(q.amountMin);
      const max = num(q.amountMax);
      if (min !== undefined || max !== undefined) {
        filter.amount = { ...(min !== undefined ? { $gte: toMinor(min) } : {}), ...(max !== undefined ? { $lte: toMinor(max) } : {}) };
      }

      const term = str(q.search);
      if (term) {
        const rx = searchRegex(term);
        const [cats, accts] = await Promise.all([
          Category.find({ organizationId: orgId, name: rx }).select('_id').lean(),
          Account.find({ organizationId: orgId, name: rx }).select('_id').lean(),
        ]);
        const acctIds = accts.map((a) => a._id);
        and.push({
          $or: [
            { description: rx },
            { reference: rx },
            { categoryId: { $in: cats.map((c) => c._id) } },
            { accountId: { $in: acctIds } },
            { fromAccountId: { $in: acctIds } },
            { toAccountId: { $in: acctIds } },
          ],
        });
      }
      if (and.length) filter.$and = and;

      const [transactions, total, sums] = await Promise.all([
        Transaction.find(filter).sort({ transactionDate: -1, createdAt: -1 }).skip(skip).limit(limit),
        Transaction.countDocuments(filter),
        // Money in and out for everything that matches, not just this page. Only
        // completed, non-voided income and expense count; transfers just move money.
        Transaction.aggregate([
          {
            $match: {
              ...filter,
              organizationId: new mongoose.Types.ObjectId(orgId),
              isVoided: { $ne: true },
              // Keep the caller's own type/status filter; otherwise count completed income and expense.
              status: filter.status ?? 'completed',
              type: filter.type ?? { $in: ['income', 'expense'] },
            },
          },
          { $match: { status: 'completed', type: { $in: ['income', 'expense'] } } },
          { $group: { _id: '$type', total: { $sum: '$amount' } } },
        ]),
      ]);
      const sumOf = (t: string) => fromMinor(sums.find((s) => s._id === t)?.total ?? 0);

      sendPaginated(res, 200, transactions, { page, limit, total }, { inflow: sumOf('income'), outflow: sumOf('expense') });
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input = parse(createTransactionSchema, req.body);
      const transaction = await ledgerService.create(actorFrom(req), input as LedgerInput);
      sendSuccess(res, 201, transaction);
      if (transaction.type === 'expense') budgetService.checkAndNotify(req.user!.organizationId!);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const changes = parse(updateTransactionSchema, req.body);
      const updated = await ledgerService.update(actorFrom(req), req.params.id as string, changes);
      sendSuccess(res, 200, updated);
      budgetService.checkAndNotify(req.user!.organizationId!);
    } catch (error) {
      next(error);
    }
  },

  /** Ledger entries are never deleted; voiding reverses them and keeps the record. */
  async void(req: Request, res: Response, next: NextFunction) {
    try {
      const { reason } = parse(voidTransactionSchema, req.body);
      const voided = await ledgerService.void(actorFrom(req), req.params.id as string, reason);
      sendSuccess(res, 200, voided);
      if (voided.type === 'expense') budgetService.checkAndNotify(req.user!.organizationId!);
    } catch (error) {
      next(error);
    }
  },
};
