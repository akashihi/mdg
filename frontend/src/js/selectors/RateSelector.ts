import { createSelector } from 'reselect';
import { getRates } from './StateGetters';
import { selectPrimaryCurrencyId } from './SettingsSelector';
import type { Rate, Currency } from '../api/model';
import { selectActiveCurrencies } from './CurrencySelector';

export const selectActiveRatesWithNames = createSelector(
    [selectActiveCurrencies, getRates, selectPrimaryCurrencyId],
    (currencies: Currency[], rates: Rate[], primaryCurrency: number): Rate[] => {
        return rates
            .filter(r => r.to === primaryCurrency)
            .flatMap(r => {
                const currency = currencies.find(c => c.id === r.from);
                return currency ? [{ ...r, currencyCode: currency.code }] : [];
            });
    }
);
