import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment';
import { describe, expect, it, vi } from 'vitest';
import { EnrichedTransaction } from '../../src/js/api/models/Transaction';
import TransactionDeleteConfirmation from '../../src/js/components/transaction/TransactionDeleteConfirmation';

const tx = {
    id: 1,
    comment: 'Groceries',
    accountNames: 'Wallet',
    timestamp: moment(),
} as unknown as EnrichedTransaction;

describe('TransactionDeleteConfirmation', () => {
    it('names the transaction and deletes it only on Delete', async () => {
        const onClose = vi.fn();
        const onDelete = vi.fn();
        render(<TransactionDeleteConfirmation tx={tx} visible={true} close={onClose} delete={onDelete} />);

        expect(screen.getByRole('dialog')).toHaveTextContent("Please confirm transaction 'Groceries' deletion");

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onDelete).not.toHaveBeenCalled();

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
        expect(onDelete).toHaveBeenCalledWith(tx);
    });

    it('shows no dialog without a transaction', () => {
        render(<TransactionDeleteConfirmation visible={true} close={vi.fn()} delete={vi.fn()} />);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
