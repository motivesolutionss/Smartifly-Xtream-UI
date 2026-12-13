"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { fetchExchangeRates, ExchangeRates, CURRENCIES } from '@/lib/currency';
import { logger } from '@/lib/logger';

interface CurrencyContextType {
    selectedCurrency: string;
    setSelectedCurrency: (currency: string) => void;
    exchangeRates: ExchangeRates;
    isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const STORAGE_KEY = 'preferred-currency';

export function CurrencyProvider({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [selectedCurrency, setSelectedCurrencyState] = useState<string>('USD');
    const [exchangeRates, setExchangeRates] = useState<ExchangeRates>({ USD: 1 });
    const [isLoading, setIsLoading] = useState(false);
    const [hasLoadedRates, setHasLoadedRates] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && CURRENCIES.some(c => c.code === saved)) {
            setSelectedCurrencyState(saved);
        }
    }, []);

    const ensureRatesLoaded = useCallback(async () => {
        if (hasLoadedRates || isLoading) return;
        setIsLoading(true);
        try {
            const rates = await fetchExchangeRates();
            setExchangeRates(rates);
            setHasLoadedRates(true);
        } catch (error) {
            logger.error('Failed to load exchange rates:', error);
        } finally {
            setIsLoading(false);
        }
    }, [hasLoadedRates, isLoading]);

    // Only fetch exchange rates when non-USD is selected or when browsing /packages
    useEffect(() => {
        if (hasLoadedRates) return;
        const needsRates = selectedCurrency !== 'USD' || pathname?.startsWith('/packages');
        if (needsRates) {
            void ensureRatesLoaded();
        }
    }, [selectedCurrency, pathname, hasLoadedRates, ensureRatesLoaded]);

    const setSelectedCurrency = (currency: string) => {
        setSelectedCurrencyState(currency);
        if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, currency);
        }
        if (currency !== 'USD' && !hasLoadedRates) {
            void ensureRatesLoaded();
        }
    };

    return (
        <CurrencyContext.Provider
            value={{
                selectedCurrency,
                setSelectedCurrency,
                exchangeRates,
                isLoading,
            }}
        >
            {children}
        </CurrencyContext.Provider>
    );
}

export function useCurrency() {
    const context = useContext(CurrencyContext);
    if (context === undefined) {
        throw new Error('useCurrency must be used within a CurrencyProvider');
    }
    return context;
}
