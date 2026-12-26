import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import TransactionCreateButton from '../components/transaction/TransactionCreateButton';
import { createTransaction } from '../actions/TransactionActions';

const mapDispatchToProps = { createTransaction };

export type TransactionCreateButtonProps = ResolveThunks<typeof mapDispatchToProps>;

export default connect(null, mapDispatchToProps)(TransactionCreateButton);
