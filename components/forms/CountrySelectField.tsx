/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { Control, Controller, FieldError } from 'react-hook-form';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Check, ChevronsUpDown } from '@/components/icons';
import { cn } from '@/lib/utils';
import countryList from 'react-select-country-list';
import { useLocale } from '@/components/LocaleProvider';

const COUNTRY_LABEL_OVERRIDES: Record<string, string> = {
    TW: 'Taiwan',
};

const COUNTRY_OPTIONS = countryList().getData().map((country) => ({
    ...country,
    label: COUNTRY_LABEL_OVERRIDES[country.value] ?? country.label,
}));

type CountrySelectProps = {
    name: string;
    label: string;
    control: Control<any>;
    error?: FieldError;
    required?: boolean;
};

const CountrySelect = ({
                           id,
                           value,
                           onChange,
                           locale,
                           t,
                       }: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    locale: string;
    t: (source: string) => string;
}) => {
    const [open, setOpen] = useState(false);
    const displayNames = new Intl.DisplayNames([locale], { type: 'region' });
    const countryName = (code: string, fallback: string) => locale === 'zh-CN' ? displayNames.of(code) ?? fallback : fallback;

    // Helper function to get flag emoji
    const getFlagEmoji = (countryCode: string) => {
        const codePoints = countryCode
            .toUpperCase()
            .split('')
            .map((char) => 127397 + char.charCodeAt(0));
        return String.fromCodePoint(...codePoints);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    data-testid='country-select'
                    aria-label={t('Country')}
                    variant='outline'
                    role='combobox'
                    aria-expanded={open}
                    className='country-select-trigger'
                >
                    {value ? (
                        <span className='flex items-center gap-2'>
              <span>{getFlagEmoji(value)}</span>
              <span>{countryName(value, COUNTRY_OPTIONS.find((c) => c.value === value)?.label ?? value)}</span>
            </span>
                    ) : (
                        t('Select your country...')
                    )}
                    <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className='w-[var(--radix-popover-trigger-width)] p-1'
                align='start'
            >
                <Command className='bg-card'>
                    <CommandInput
                        data-testid='country-search'
                        placeholder={t('Search countries...')}
                        className='country-select-input'
                    />
                    <CommandEmpty className='country-select-empty'>
                        {t('No country found.')}
                    </CommandEmpty>
                    <CommandList className='max-h-60 bg-card scrollbar-hide-default'>
                        <CommandGroup className='bg-card'>
                            {COUNTRY_OPTIONS.map((country) => (
                                <CommandItem
                                    key={country.value}
                                    data-testid={`country-option-${country.value}`}
                                    value={`${country.value} ${countryName(country.value, country.label)}`}
                                    onSelect={() => {
                                        onChange(country.value);
                                        setOpen(false);
                                    }}
                                    className='country-select-item'
                                >
                                    <Check
                                        className={cn(
                                            'mr-2 h-4 w-4 text-brand',
                                            value === country.value ? 'opacity-100' : 'opacity-0'
                                        )}
                                    />
                                    <span className='flex items-center gap-2'>
                    <span>{getFlagEmoji(country.value)}</span>
                    <span>{countryName(country.value, country.label)}</span>
                  </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};

export const CountrySelectField = ({
                                       name,
                                       label,
                                       control,
                                       error,
                                       required = false,
                                   }: CountrySelectProps) => {
    const { locale, t } = useLocale();
    return (
        <div className='space-y-2'>
            <Label htmlFor={name} className='form-label'>
                {t(label)}
            </Label>
            <Controller
                name={name}
                control={control}
                rules={{
                    required: required ? t(`Please select ${label.toLowerCase()}`) : false,
                }}
                render={({ field }) => (
                    <CountrySelect id={name} value={field.value} onChange={field.onChange} locale={locale} t={t} />
                )}
            />
            {error && <p className='text-[13px] text-danger'>{error.message}</p>}
            <p className='text-[12.5px] text-faint'>
                {t('Helps us show market data and news relevant to you.')}
            </p>
        </div>
    );
};
