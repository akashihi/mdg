import { describe, expect, it } from 'vitest';
import { EditedOperation, EditedTransaction } from '../../src/js/api/models/Transaction';
import {
    validateAccountSelected,
    validateOperationAmount,
    validateRate,
    validateTransaction,
} from '../../src/js/util/TransactionValidation';

const transaction = (...ops: [amount: number, rate?: number][]): EditedTransaction => {
    const operations = ops.map(
        ([amount, rate]): EditedOperation => ({
            account_id: 1,
            amount,
            rate,
            amountValue: String(amount),
            rateValue: String(rate),
        })
    );
    return { id: -1, timestamp: '2017-02-04T10:00:00', operations, editedOperations: operations };
};

describe('validateOperationAmount', () => {
    it.each(['0', '5', '-5', '10.5', '10.55', '-0.01', 42])('accepts %s', amount => {
        expect(validateOperationAmount(amount)).toBeNull();
    });
    it.each(['', '-', '5.', '1.234', '1,5', 'abc', '1+2', undefined])('rejects %s', amount => {
        expect(validateOperationAmount(amount)).toBe('Amount is invalid');
    });
});

describe('validateRate', () => {
    it.each(['1', '0.12345', '30', undefined, ''])('accepts %s', rate => expect(validateRate(rate)).toBeNull());
    it.each(['0.123456', 'abc', '1,5'])('rejects %s', rate => expect(validateRate(rate)).toBe('Rate is invalid'));
});

describe('validateAccountSelected', () => {
    it('rejects a missing account and the placeholder', () => {
        expect(validateAccountSelected(1)).toBeNull();
        expect(validateAccountSelected(-1)).toBe('Account is not selected');
        expect(validateAccountSelected(undefined)).toBe('Account is not selected');
    });
});

describe('validateTransaction', () => {
    it('accepts a balanced transaction', () => {
        expect(validateTransaction(transaction([-150], [50], [100]))).toBeNull();
        expect(validateTransaction(transaction([-0.3], [0.1], [0.2]))).toBeNull();
    });

    it('ignores zero operations', () => {
        expect(validateTransaction(transaction([0], [0]))).toBe('Empty transaction');
        expect(validateTransaction(transaction([-10], [10], [0]))).toBeNull();
    });

    it('reports by how much a transaction is off', () => {
        expect(validateTransaction(transaction([-100], [70]))).toBe('Transaction not balanced, disbalance is: -30.00');
        expect(validateTransaction(transaction([-100, 1], [100.01, 1]))).toMatch(/disbalance is: 0.01/);
    });

    it('applies rates, forgiving less than one unit of rounding only for them', () => {
        expect(validateTransaction(transaction([-100, 1], [200, 0.5]))).toBeNull();
        expect(validateTransaction(transaction([-100, 1], [201, 0.5]))).toBeNull();
        expect(validateTransaction(transaction([-100, 1], [202, 0.5]))).toMatch(/disbalance is: 1.00/);
    });

    it('rejects amounts that are not numbers', () => {
        expect(validateTransaction(transaction([NaN], [10]))).toBe('Empty transaction');
    });
});
